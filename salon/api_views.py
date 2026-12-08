from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.cache import never_cache
from datetime import datetime, timedelta, time
from django.utils import timezone
import json
import re
from decimal import Decimal
from django.db import transaction, OperationalError
from django.core.exceptions import ValidationError
from django.core.validators import validate_email

from .models import (
    Customer,
    Service,
    Stylist,
    Appointment,
    AppointmentService,
    Payment,
    RescheduleHistory
)


def validate_positive_id(value):

    if type(value) is int:
        result = value

    elif isinstance(value, str):

        if not re.fullmatch(r"[0-9]{1,19}", value):
            raise ValueError("Invalid ID.")

        result = int(value)

    else:
        raise ValueError("Invalid ID.")

    if not 1 <= result <= 9223372036854775807:
        raise ValueError("Invalid ID.")

    return result


@require_GET
def get_services(request):

    services = Service.objects.filter(
        is_active=True
    ).order_by("id")

    services_data = []

    for service in services:

        services_data.append({
            "id": service.id,
            "name": service.name,
            "description": service.description,
            "price": float(service.price),
            "duration": service.duration,
            "image": service.image.url if service.image else ""
        })

    return JsonResponse({
        "success": True,
        "count": len(services_data),
        "services": services_data
    })


@require_GET
def get_stylists(request):

    service_ids = request.GET.getlist("service_ids")

    try:

        service_ids = list(set(
            validate_positive_id(service_id)
            for service_id in service_ids
        ))

        if any(service_id <= 0 for service_id in service_ids):
            raise ValueError

    except (ValueError, TypeError, OverflowError):

        return JsonResponse({
            "success": False,
            "message": "Invalid service IDs."
        }, status=400)

    stylists = Stylist.objects.filter(
        is_available=True
    ).order_by("name")

    if service_ids:

        active_services = Service.objects.filter(
            id__in=service_ids,
            is_active=True
        )

        if active_services.count() != len(service_ids):

            return JsonResponse({
                "success": False,
                "message": "One or more selected services are unavailable."
            }, status=400)

        for service_id in service_ids:

            stylists = stylists.filter(
                services__id=service_id
            )

    stylists = stylists.distinct().prefetch_related("services")

    stylists_data = []

    for stylist in stylists:

        stylists_data.append({
            "id": stylist.id,
            "name": stylist.name,
            "specialization": stylist.specialization,
            "experience": stylist.experience,
            "rating": float(stylist.rating),
            "image": stylist.image.url if stylist.image else "",
            "is_available": stylist.is_available,
            "services": [
                {
                    "id": service.id,
                    "name": service.name
                }
                for service in stylist.services.all()
                if service.is_active
            ]
        })

    return JsonResponse({
        "success": True,
        "count": len(stylists_data),
        "stylists": stylists_data
    })


@never_cache
@require_GET
def get_slots(request):

    date_value = request.GET.get("date", "")
    stylist_id = request.GET.get("stylist_id", "")
    service_ids = request.GET.getlist("service_ids")

    try:

        selected_date = datetime.strptime(
            date_value, "%Y-%m-%d"
        ).date()

        service_ids = list(set(
            validate_positive_id(value)
            for value in service_ids
        ))

        if not service_ids:
            raise ValueError

        if stylist_id != "any":

            stylist_id = validate_positive_id(stylist_id)

    except (ValueError, TypeError, OverflowError):

        return JsonResponse({
            "success": False,
            "message": "Invalid date, stylist or service IDs."
        }, status=400)

    current_datetime = timezone.localtime(timezone.now())

    if selected_date < current_datetime.date():

        return JsonResponse({
            "success": False,
            "message": "Past dates are not allowed."
        }, status=400)

    services = list(
        Service.objects.filter(
            id__in=service_ids,
            is_active=True
        )
    )

    if len(services) != len(service_ids):

        return JsonResponse({
            "success": False,
            "message": "Selected services are unavailable."
        }, status=400)

    total_duration = sum(
        service.duration for service in services
    )

    stylists = Stylist.objects.filter(
        is_available=True
    )

    if stylist_id != "any":

        stylists = stylists.filter(id=stylist_id)

    for service_id in service_ids:

        stylists = stylists.filter(
            services__id=service_id
        )

    stylists = list(stylists.distinct())

    if not stylists:

        return JsonResponse({
            "success": False,
            "message": "No suitable stylist is available."
        }, status=400)

    appointments = Appointment.objects.filter(
        stylist_id__in=[
            stylist.id for stylist in stylists
        ],
        appointment_date=selected_date,
        status__in=[
            "pending",
            "confirmed",
            "rescheduled",
            "completed"
        ]
    )

    booked_intervals = {}

    for appointment in appointments:

        booked_intervals.setdefault(
            appointment.stylist_id, []
        ).append((
            appointment.appointment_time,
            appointment.end_time
        ))

    opening_time = datetime.combine(
        selected_date, time(10, 0)
    )

    closing_time = datetime.combine(
        selected_date, time(20, 0)
    )

    slot_start = opening_time

    slots = []

    while slot_start < closing_time:

        slot_end = slot_start + timedelta(
            minutes=total_duration
        )

        available_stylists = []

        aware_slot_start = timezone.make_aware(
            slot_start,
            timezone.get_current_timezone()
        )

        if (
            slot_end <= closing_time
            and aware_slot_start > current_datetime
        ):

            for stylist in stylists:

                intervals = booked_intervals.get(
                    stylist.id, []
                )

                has_overlap = any(
                    slot_start.time() < booked_end
                    and slot_end.time() > booked_start
                    for booked_start, booked_end in intervals
                )

                if not has_overlap:

                    available_stylists.append(stylist.id)

        slots.append({
            "time": slot_start.strftime("%I:%M %p").lstrip("0"),
            "value": slot_start.strftime("%H:%M"),
            "minutes": (
                slot_start.hour * 60
                + slot_start.minute
            ),
            "available": bool(available_stylists),
            "available_stylist_ids": available_stylists
        })

        slot_start += timedelta(minutes=30)

    return JsonResponse({
        "success": True,
        "date": selected_date.isoformat(),
        "total_duration": total_duration,
        "opening_time": "10:00 AM",
        "closing_time": "8:00 PM",
        "slots": slots
    })


@never_cache
@require_POST
def create_booking(request):

    try:

        data = json.loads(request.body)

        if not isinstance(data, dict):
            raise ValueError

        customer_data = data.get("customer", {})

        if not isinstance(customer_data, dict):
            raise ValueError

        full_name = customer_data.get("fullName", "").strip()
        email = customer_data.get("email", "").strip().lower()
        phone = customer_data.get("phone", "").strip()
        suggestions = customer_data.get("suggestions", "").strip()

        service_ids = data.get("service_ids", [])

        if not isinstance(service_ids, list):
            raise ValueError

        service_ids = list(set(
            validate_positive_id(value)
            for value in service_ids
        ))

        stylist_id = data.get("stylist_id", "any")

        if stylist_id != "any":

            stylist_id = validate_positive_id(stylist_id)

        selected_date = datetime.strptime(
            data.get("date", ""),
            "%Y-%m-%d"
        ).date()

        selected_time = datetime.strptime(
            data.get("time", ""),
            "%H:%M"
        ).time()

        payment_method = data.get("payment_method", "")

    except (
        ValueError,
        TypeError,
        AttributeError,
        OverflowError,
        RecursionError
    ):

        return JsonResponse({
            "success": False,
            "message": "Invalid booking details."
        }, status=400)

    if (
        len(full_name) < 2
        or len(full_name) > 100
        or not any(char.isalpha() for char in full_name)
    ):

        return JsonResponse({
            "success": False,
            "message": "Please enter a valid full name."
        }, status=400)

    try:

        validate_email(email)

        if len(email) > 254:
            raise ValidationError("Email is too long.")

    except ValidationError:

        return JsonResponse({
            "success": False,
            "message": "Please enter a valid email address."
        }, status=400)

    if not re.fullmatch(r"[6-9][0-9]{9}", phone):

        return JsonResponse({
            "success": False,
            "message": "Please enter a valid mobile number."
        }, status=400)

    if len(suggestions) > 1000:

        return JsonResponse({
            "success": False,
            "message": "Suggestions are too long."
        }, status=400)

    if not service_ids:

        return JsonResponse({
            "success": False,
            "message": "Please select valid services."
        }, status=400)

    payment_methods = {
        "UPI": "upi",
        "Card": "card",
        "Pay at Salon": "pay_at_salon"
    }

    if (
        not isinstance(payment_method, str)
        or payment_method not in payment_methods
    ):

        return JsonResponse({
            "success": False,
            "message": "Invalid payment method."
        }, status=400)

    appointment_start = datetime.combine(
        selected_date,
        selected_time
    )

    aware_start = timezone.make_aware(
        appointment_start,
        timezone.get_current_timezone()
    )

    if aware_start <= timezone.now():

        return JsonResponse({
            "success": False,
            "message": "Past appointment times are not allowed."
        }, status=400)

    if (
        selected_time < time(10, 0)
        or selected_time >= time(20, 0)
        or selected_time.minute not in [0, 30]
    ):

        return JsonResponse({
            "success": False,
            "message": "Invalid appointment time."
        }, status=400)

    try:

        with transaction.atomic():

            services = list(
                Service.objects.filter(
                    id__in=service_ids,
                    is_active=True
                )
            )

            if len(services) != len(service_ids):

                return JsonResponse({
                    "success": False,
                    "message": "Selected services are unavailable."
                }, status=400)

            total_duration = sum(
                service.duration for service in services
            )

            service_amount = sum(
                (
                    service.price
                    for service in services
                ),
                Decimal("0.00")
            )

            booking_fee = Decimal("0.00")

            total_amount = service_amount + booking_fee

            appointment_end = (
                appointment_start
                + timedelta(minutes=total_duration)
            )

            closing_time = datetime.combine(
                selected_date,
                time(20, 0)
            )

            if appointment_end > closing_time:

                return JsonResponse({
                    "success": False,
                    "message": "Appointment exceeds salon working hours."
                }, status=400)

            if aware_start <= timezone.now():

                return JsonResponse({
                    "success": False,
                    "message": "Selected time has already passed."
                }, status=400)

            stylists = Stylist.objects.filter(
                is_available=True
            )

            if stylist_id != "any":

                stylists = stylists.filter(id=stylist_id)

            for service_id in service_ids:

                stylists = stylists.filter(
                    services__id=service_id
                )

            stylists = stylists.distinct().order_by(
                "-rating", "id"
            )

            assigned_stylist = None

            for stylist in stylists:

                overlapping_booking = (
                    Appointment.objects.filter(
                        stylist=stylist,
                        appointment_date=selected_date,
                        status__in=[
                            "pending",
                            "confirmed",
                            "rescheduled",
                            "completed"
                        ],
                        appointment_time__lt=appointment_end.time(),
                        end_time__gt=selected_time
                    ).exists()
                )

                if not overlapping_booking:

                    assigned_stylist = stylist
                    break

            if assigned_stylist is None:

                return JsonResponse({
                    "success": False,
                    "message": "Selected slot is unavailable. Please choose another slot."
                }, status=409)

            customer = Customer.objects.create(
                full_name=full_name,
                email=email,
                phone=phone,
                country_code="+91"
            )

            appointment = Appointment.objects.create(
                customer=customer,
                stylist=assigned_stylist,
                appointment_date=selected_date,
                appointment_time=selected_time,
                end_time=appointment_end.time(),
                total_duration=total_duration,
                service_amount=service_amount,
                booking_fee=booking_fee,
                total_amount=total_amount,
                suggestions=suggestions,
                status="confirmed"
            )

            AppointmentService.objects.bulk_create([
                AppointmentService(
                    appointment=appointment,
                    service=service,
                    service_price=service.price,
                    service_duration=service.duration
                )
                for service in services
            ])

            payment_status = (
                "pending"
                if payment_method == "Pay at Salon"
                else "demo_paid"
            )

            payment = Payment.objects.create(
                appointment=appointment,
                payment_method=payment_methods[payment_method],
                amount=total_amount,
                status=payment_status
            )

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database temporarily unavailable. Please try again."
        }, status=503)

    booking_ids = request.session.get(
        "booking_ids", []
    )

    booking_ids.append(appointment.booking_id)

    request.session["booking_ids"] = booking_ids

    request.session["latest_booking_id"] = (
        appointment.booking_id
    )

    return JsonResponse({
        "success": True,
        "message": "Appointment booked successfully.",
        "booking": {
            "bookingId": appointment.booking_id,
            "customer": {
                "fullName": customer.full_name,
                "email": customer.email,
                "phone": customer.phone,
                "countryCode": customer.country_code,
                "suggestions": appointment.suggestions
            },
            "services": [
                {
                    "id": service.id,
                    "name": service.name,
                    "price": float(service.price),
                    "duration": service.duration
                }
                for service in services
            ],
            "stylist": assigned_stylist.name,
            "stylistId": assigned_stylist.id,
            "date": selected_date.isoformat(),
            "time": appointment_start.strftime(
                "%I:%M %p"
            ).lstrip("0"),
            "endTime": appointment_end.strftime(
                "%I:%M %p"
            ).lstrip("0"),
            "duration": total_duration,
            "status": "Confirmed",
            "createdAt": appointment.created_at.isoformat(),
            "payment": {
                "method": payment_method,
                "serviceAmount": float(service_amount),
                "bookingFee": float(booking_fee),
                "totalAmount": float(total_amount),
                "status": (
                    "Pending"
                    if payment.status == "pending"
                    else "Demo Paid"
                )
            }
        }
    }, status=201)


def serialize_booking(appointment):

    customer = appointment.customer

    payment = appointment.payment

    appointment_services = (
        appointment.appointment_services
        .select_related("service")
        .all()
    )

    services_data = []

    for item in appointment_services:

        services_data.append({
            "id": item.service.id,
            "name": item.service.name,
            "price": float(item.service_price),
            "duration": item.service_duration
        })

    latest_reschedule = (
        appointment.reschedule_history
        .order_by("-rescheduled_at")
        .first()
    )

    return {
        "bookingId": appointment.booking_id,

        "customer": {
            "fullName": customer.full_name,
            "email": customer.email,
            "phone": customer.phone,
            "countryCode": customer.country_code,
            "suggestions": appointment.suggestions
        },

        "services": services_data,

        "stylist": appointment.stylist.name,

        "stylistId": appointment.stylist.id,

        "date": appointment.appointment_date.isoformat(),

        "time": appointment.appointment_time.strftime(
            "%I:%M %p"
        ).lstrip("0"),

        "timeValue": appointment.appointment_time.strftime(
            "%H:%M"
        ),

        "endTime": appointment.end_time.strftime(
            "%I:%M %p"
        ).lstrip("0"),

        "duration": appointment.total_duration,

        "status": appointment.get_status_display(),

        "createdAt": appointment.created_at.isoformat(),

        "updatedAt": appointment.updated_at.isoformat(),

        "cancelledAt": (
            appointment.cancelled_at.isoformat()
            if appointment.cancelled_at
            else None
        ),

        "rescheduledAt": (
            appointment.rescheduled_at.isoformat()
            if appointment.rescheduled_at
            else None
        ),

        "rescheduleCount": appointment.reschedule_count,

        "previousDate": (
            latest_reschedule.previous_date.isoformat()
            if latest_reschedule
            else None
        ),

        "previousTime": (
            latest_reschedule.previous_time.strftime(
                "%I:%M %p"
            ).lstrip("0")
            if latest_reschedule
            else None
        ),

        "payment": {
            "method": payment.get_payment_method_display(),

            "serviceAmount": float(
                appointment.service_amount
            ),

            "bookingFee": float(
                appointment.booking_fee
            ),

            "totalAmount": float(
                appointment.total_amount
            ),

            "status": payment.get_status_display(),

            "transactionId": payment.transaction_id
        }
    }


@never_cache
@require_GET
def get_booking(request, booking_id=None):

    if booking_id is None:

        booking_id = request.session.get(
            "latest_booking_id"
        )

    if not booking_id:

        return JsonResponse({
            "success": False,
            "message": "No booking found."
        }, status=404)

    allowed_booking_ids = request.session.get(
        "booking_ids", []
    )

    if booking_id not in allowed_booking_ids:

        return JsonResponse({
            "success": False,
            "message": "Booking not found."
        }, status=404)

    try:

        appointment = (
            Appointment.objects
            .select_related(
                "customer",
                "stylist",
                "payment"
            )
            .get(booking_id=booking_id)
        )

    except Appointment.DoesNotExist:

        return JsonResponse({
            "success": False,
            "message": "Booking not found."
        }, status=404)

    return JsonResponse({
        "success": True,
        "booking": serialize_booking(appointment)
    })


@never_cache
@require_POST
def cancel_booking(request, booking_id):

    allowed_booking_ids = request.session.get(
        "booking_ids", []
    )

    if booking_id not in allowed_booking_ids:

        return JsonResponse({
            "success": False,
            "message": "Booking not found."
        }, status=404)

    try:

        with transaction.atomic():

            try:

                appointment = (
                    Appointment.objects
                    .select_for_update()
                    .select_related(
                        "customer",
                        "stylist",
                        "payment"
                    )
                    .get(booking_id=booking_id)
                )

            except Appointment.DoesNotExist:

                return JsonResponse({
                    "success": False,
                    "message": "Booking not found."
                }, status=404)

            if appointment.status == "cancelled":

                return JsonResponse({
                    "success": True,
                    "message": "Appointment is already cancelled.",
                    "booking": serialize_booking(appointment)
                })

            if appointment.status not in [
                "pending",
                "confirmed",
                "rescheduled"
            ]:

                return JsonResponse({
                    "success": False,
                    "message": "This appointment cannot be cancelled."
                }, status=409)

            appointment_datetime = datetime.combine(
                appointment.appointment_date,
                appointment.appointment_time
            )

            aware_appointment_datetime = (
                timezone.make_aware(
                    appointment_datetime,
                    timezone.get_current_timezone()
                )
            )

            if aware_appointment_datetime <= timezone.now():

                return JsonResponse({
                    "success": False,
                    "message": "Past or started appointments cannot be cancelled."
                }, status=400)

            payment = appointment.payment

            if payment.status == "paid":

                return JsonResponse({
                    "success": False,
                    "message": "Please contact the salon for payment refund and cancellation."
                }, status=409)

            appointment.status = "cancelled"

            appointment.cancelled_at = timezone.now()

            appointment.save(
                update_fields=[
                    "status",
                    "cancelled_at",
                    "updated_at"
                ]
            )

            if payment.status in [
                "pending",
                "demo_paid"
            ]:

                payment.status = "cancelled"

                payment.save(
                    update_fields=[
                        "status",
                        "updated_at"
                    ]
                )

            booking_data = serialize_booking(appointment)

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database temporarily unavailable. Please try again."
        }, status=503)

    return JsonResponse({
        "success": True,
        "message": "Appointment cancelled successfully.",
        "booking": booking_data
    })


@never_cache
@require_POST
def reschedule_booking(request, booking_id):

    allowed_booking_ids = request.session.get(
        "booking_ids", []
    )

    if booking_id not in allowed_booking_ids:

        return JsonResponse({
            "success": False,
            "message": "Booking not found."
        }, status=404)

    try:

        data = json.loads(request.body)

        if not isinstance(data, dict):
            raise ValueError

        new_date = datetime.strptime(
            data.get("date", ""),
            "%Y-%m-%d"
        ).date()

        new_time = datetime.strptime(
            data.get("time", ""),
            "%H:%M"
        ).time()

        reason = data.get("reason", "").strip()

    except (
        ValueError,
        TypeError,
        AttributeError,
        OverflowError,
        RecursionError
    ):

        return JsonResponse({
            "success": False,
            "message": "Invalid date or time."
        }, status=400)

    if len(reason) > 1000:

        return JsonResponse({
            "success": False,
            "message": "Reschedule reason is too long."
        }, status=400)

    if (
        new_time < time(10, 0)
        or new_time >= time(20, 0)
        or new_time.minute not in [0, 30]
    ):

        return JsonResponse({
            "success": False,
            "message": "Invalid appointment time."
        }, status=400)

    new_start = datetime.combine(
        new_date,
        new_time
    )

    aware_new_start = timezone.make_aware(
        new_start,
        timezone.get_current_timezone()
    )

    if aware_new_start <= timezone.now():

        return JsonResponse({
            "success": False,
            "message": "Past appointment times are not allowed."
        }, status=400)

    try:

        with transaction.atomic():

            try:

                appointment = (
                    Appointment.objects
                    .select_for_update()
                    .select_related(
                        "customer",
                        "stylist",
                        "payment"
                    )
                    .get(booking_id=booking_id)
                )

            except Appointment.DoesNotExist:

                return JsonResponse({
                    "success": False,
                    "message": "Booking not found."
                }, status=404)

            if appointment.status not in [
                "pending",
                "confirmed",
                "rescheduled"
            ]:

                return JsonResponse({
                    "success": False,
                    "message": "This appointment cannot be rescheduled."
                }, status=409)

            current_start = datetime.combine(
                appointment.appointment_date,
                appointment.appointment_time
            )

            aware_current_start = timezone.make_aware(
                current_start,
                timezone.get_current_timezone()
            )

            if aware_current_start <= timezone.now():

                return JsonResponse({
                    "success": False,
                    "message": "Past or started appointments cannot be rescheduled."
                }, status=400)

            if (
                new_date == appointment.appointment_date
                and new_time == appointment.appointment_time
            ):

                return JsonResponse({
                    "success": False,
                    "message": "Please select a different date or time."
                }, status=400)

            if aware_new_start <= timezone.now():

                return JsonResponse({
                    "success": False,
                    "message": "Selected time has already passed."
                }, status=400)

            if not appointment.stylist.is_available:

                return JsonResponse({
                    "success": False,
                    "message": "Your stylist is currently unavailable."
                }, status=409)

            new_end = new_start + timedelta(
                minutes=appointment.total_duration
            )

            closing_time = datetime.combine(
                new_date,
                time(20, 0)
            )

            if new_end > closing_time:

                return JsonResponse({
                    "success": False,
                    "message": "Appointment exceeds salon working hours."
                }, status=400)

            overlapping_booking = (
                Appointment.objects.filter(
                    stylist=appointment.stylist,
                    appointment_date=new_date,
                    status__in=[
                        "pending",
                        "confirmed",
                        "rescheduled",
                        "completed"
                    ],
                    appointment_time__lt=new_end.time(),
                    end_time__gt=new_time
                )
                .exclude(pk=appointment.pk)
                .exists()
            )

            if overlapping_booking:

                return JsonResponse({
                    "success": False,
                    "message": "Selected slot is unavailable. Please choose another slot."
                }, status=409)

            previous_date = appointment.appointment_date

            previous_time = appointment.appointment_time

            appointment.appointment_date = new_date

            appointment.appointment_time = new_time

            appointment.end_time = new_end.time()

            appointment.status = "rescheduled"

            appointment.rescheduled_at = timezone.now()

            appointment.reschedule_count += 1

            appointment.save(
                update_fields=[
                    "appointment_date",
                    "appointment_time",
                    "end_time",
                    "status",
                    "rescheduled_at",
                    "reschedule_count",
                    "updated_at"
                ]
            )

            RescheduleHistory.objects.create(
                appointment=appointment,
                previous_date=previous_date,
                previous_time=previous_time,
                new_date=new_date,
                new_time=new_time,
                additional_charges=Decimal("0.00"),
                reason=reason
            )

            booking_data = serialize_booking(appointment)

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database temporarily unavailable. Please try again."
        }, status=503)

    return JsonResponse({
        "success": True,
        "message": "Appointment rescheduled successfully.",
        "booking": booking_data,
        "additionalCharges": 0
    })


@never_cache
@require_GET
def get_reschedule_slots(request, booking_id):

    if booking_id not in request.session.get(
        "booking_ids", []
    ):

        return JsonResponse({
            "success": False,
            "message": "Booking not found."
        }, status=404)

    try:

        selected_date = datetime.strptime(
            request.GET.get("date", ""),
            "%Y-%m-%d"
        ).date()

    except (ValueError, TypeError, OverflowError):

        return JsonResponse({
            "success": False,
            "message": "Invalid date."
        }, status=400)

    now = timezone.localtime(timezone.now())

    if selected_date < now.date():

        return JsonResponse({
            "success": False,
            "message": "Past dates are not allowed."
        }, status=400)

    try:

        appointment = (
            Appointment.objects
            .select_related("stylist")
            .get(booking_id=booking_id)
        )

        if appointment.status not in [
            "pending",
            "confirmed",
            "rescheduled"
        ]:

            return JsonResponse({
                "success": False,
                "message": "This appointment cannot be rescheduled."
            }, status=409)

        original_start = timezone.make_aware(
            datetime.combine(
                appointment.appointment_date,
                appointment.appointment_time
            ),
            timezone.get_current_timezone()
        )

        if original_start <= now:

            return JsonResponse({
                "success": False,
                "message": "Past or started appointments cannot be rescheduled."
            }, status=400)

        if not appointment.stylist.is_available:

            return JsonResponse({
                "success": False,
                "message": "Your stylist is currently unavailable."
            }, status=409)

        duration = appointment.total_duration

        intervals = list(
            Appointment.objects.filter(
                stylist_id=appointment.stylist_id,
                appointment_date=selected_date,
                status__in=[
                    "pending",
                    "confirmed",
                    "rescheduled",
                    "completed"
                ]
            )
            .exclude(pk=appointment.pk)
            .values_list(
                "appointment_time",
                "end_time"
            )
        )

        slot_start = datetime.combine(
            selected_date,
            time(10, 0)
        )

        closing_time = datetime.combine(
            selected_date,
            time(20, 0)
        )

        slots = []

        while slot_start < closing_time:

            slot_end = slot_start + timedelta(
                minutes=duration
            )

            aware_start = timezone.make_aware(
                slot_start,
                timezone.get_current_timezone()
            )

            is_original = (
                selected_date == appointment.appointment_date
                and slot_start.time() == appointment.appointment_time
            )

            available = (
                not is_original
                and aware_start > now
                and slot_end <= closing_time
                and not any(
                    slot_start.time() < end
                    and slot_end.time() > start
                    for start, end in intervals
                )
            )

            slots.append({
                "time": slot_start.strftime(
                    "%I:%M %p"
                ).lstrip("0"),

                "value": slot_start.strftime("%H:%M"),

                "minutes": (
                    slot_start.hour * 60
                    + slot_start.minute
                ),

                "available": available,

                "available_stylist_ids": (
                    [appointment.stylist_id]
                    if available
                    else []
                ),

                "is_original": is_original
            })

            slot_start += timedelta(minutes=30)

        return JsonResponse({
            "success": True,

            "booking_id": booking_id,

            "date": selected_date.isoformat(),

            "stylist_id": appointment.stylist_id,

            "total_duration": duration,

            "opening_time": "10:00 AM",

            "closing_time": "8:00 PM",

            "additionalCharges": 0,

            "slots": slots
        })

    except Appointment.DoesNotExist:

        return JsonResponse({
            "success": False,
            "message": "Booking not found."
        }, status=404)

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database temporarily unavailable. Please try again."
        }, status=503)