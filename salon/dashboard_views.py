from decimal import Decimal
from datetime import timedelta, date
from urllib.parse import urlencode

from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib import messages
from django.contrib.admin.views.decorators import staff_member_required
from django.views.decorators.http import require_http_methods, require_POST
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.db.models import Count, Q, Sum, Avg
from django.db.models.functions import TruncDate
from django.core.paginator import Paginator
from django.utils import timezone

from .models import Customer, Service, Stylist, Appointment, Payment


@never_cache
@csrf_protect
@require_http_methods(["GET", "POST"])
def admin_login(request):

    if (
        request.user.is_authenticated
        and request.user.is_active
        and request.user.is_staff
    ):
        return redirect("dashboard:index")

    context = {
        "username": "",
        "error": ""
    }

    if request.method == "POST":

        username = request.POST.get("username", "").strip()
        password = request.POST.get("password", "")

        context["username"] = username

        if not username or not password:
            context["error"] = "Please enter your username and password."
            return render(request, "dashboard/login.html", context)

        if len(username) > 150:
            context["error"] = "Invalid username or password."
            return render(request, "dashboard/login.html", context)

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is not None and user.is_active and user.is_staff:

            login(request, user)

            messages.success(
                request,
                "Welcome to the SalonEase Admin Dashboard!"
            )

            return redirect("dashboard:index")

        context["error"] = (
            "Invalid credentials or unauthorized admin access."
        )

    return render(request, "dashboard/login.html", context)


@never_cache
@staff_member_required(login_url="dashboard:login")
def admin_dashboard(request):

    today = timezone.localdate()

    appointment_stats = Appointment.objects.aggregate(
        total_appointments=Count("id"),
        today_appointments=Count(
            "id",
            filter=Q(appointment_date=today) & ~Q(status="cancelled")
        ),
        pending_appointments=Count(
            "id", filter=Q(status="pending")
        ),
        confirmed_appointments=Count(
            "id", filter=Q(status="confirmed")
        ),
        completed_appointments=Count(
            "id", filter=Q(status="completed")
        ),
        cancelled_appointments=Count(
            "id", filter=Q(status="cancelled")
        ),
        rescheduled_appointments=Count(
            "id", filter=Q(status="rescheduled")
        )
    )

    total_customers = Customer.objects.count()
    total_employees = Stylist.objects.count()

    available_employees = Stylist.objects.filter(
        is_available=True
    ).count()

    total_services = Service.objects.count()

    active_services = Service.objects.filter(
        is_active=True
    ).count()

    payment_stats = Payment.objects.aggregate(
        total_revenue=Sum(
            "amount",
            filter=Q(status="paid"),
            default=Decimal("0.00")
        ),
        pending_amount=Sum(
            "amount",
            filter=Q(status="pending"),
            default=Decimal("0.00")
        ),
        demo_payment_amount=Sum(
            "amount",
            filter=Q(status="demo_paid"),
            default=Decimal("0.00")
        ),
        successful_payments=Count(
            "id", filter=Q(status="paid")
        ),
        pending_payments=Count(
            "id", filter=Q(status="pending")
        ),
        demo_payments=Count(
            "id", filter=Q(status="demo_paid")
        ),
        refunded_payments=Count(
            "id", filter=Q(status="refunded")
        ),
        failed_payments=Count(
            "id", filter=Q(status="failed")
        ),
        cancelled_payments=Count(
            "id", filter=Q(status="cancelled")
        )
    )

    start_date = today - timedelta(days=6)

    revenue_records = (
        Payment.objects.filter(
            status="paid",
            paid_at__isnull=False,
            paid_at__date__gte=start_date,
            paid_at__date__lte=today
        )
        .annotate(
            payment_date=TruncDate(
                "paid_at",
                tzinfo=timezone.get_current_timezone()
            )
        )
        .values("payment_date")
        .annotate(daily_total=Sum("amount"))
        .order_by("payment_date")
    )

    revenue_by_date = {
        record["payment_date"]: record["daily_total"]
        for record in revenue_records
    }

    revenue_labels = []
    revenue_values = []
    weekly_revenue = Decimal("0.00")

    for day_number in range(7):

        current_day = start_date + timedelta(days=day_number)

        daily_revenue = revenue_by_date.get(
            current_day,
            Decimal("0.00")
        )

        revenue_labels.append(
            current_day.strftime("%d %b")
        )

        revenue_values.append(float(daily_revenue))

        weekly_revenue += daily_revenue

    recent_appointments = (
        Appointment.objects
        .select_related("customer", "stylist")
        .prefetch_related("services")
        .order_by("-created_at", "-id")[:5]
    )

    context = {
        "admin_name": (
            request.user.get_full_name()
            or request.user.username
        ),
        "page_title": "Dashboard Overview",
        "today": today,
        "total_customers": total_customers,
        "total_employees": total_employees,
        "available_employees": available_employees,
        "total_services": total_services,
        "active_services": active_services,
        "revenue_labels": revenue_labels,
        "revenue_values": revenue_values,
        "weekly_revenue": weekly_revenue,
        "recent_appointments": recent_appointments,
        **appointment_stats,
        **payment_stats
    }

    return render(request, "dashboard/index.html", context)


@never_cache
@csrf_protect
@require_POST
@staff_member_required(login_url="dashboard:login")
def admin_logout(request):

    logout(request)

    messages.success(
        request,
        "You have been logged out successfully."
    )

    return redirect("dashboard:login")


@never_cache
@staff_member_required(login_url="dashboard:login")
@require_http_methods(["GET"])
def admin_appointments(request):

    appointment_stats = Appointment.objects.aggregate(
        total_appointments=Count("id"),
        confirmed_appointments=Count(
            "id", filter=Q(status="confirmed")
        ),
        completed_appointments=Count(
            "id", filter=Q(status="completed")
        ),
        cancelled_appointments=Count(
            "id", filter=Q(status="cancelled")
        ),
        pending_appointments=Count(
            "id", filter=Q(status="pending")
        ),
        rescheduled_appointments=Count(
            "id", filter=Q(status="rescheduled")
        )
    )

    appointments = (
        Appointment.objects
        .select_related("customer", "stylist", "payment")
        .prefetch_related("services")
    )

    employees = Stylist.objects.all().order_by("name", "id")

    search = request.GET.get("search", "").strip()[:150]
    selected_status = request.GET.get("status", "").strip()
    selected_employee = request.GET.get("employee", "").strip()
    from_date = request.GET.get("from_date", "").strip()
    to_date = request.GET.get("to_date", "").strip()
    selected_sort = request.GET.get("sort", "newest").strip()

    filter_errors = []

    if search:

        appointments = appointments.filter(
            Q(booking_id__icontains=search)
            | Q(customer__full_name__icontains=search)
            | Q(customer__phone__icontains=search)
            | Q(customer__email__icontains=search)
        )

    valid_statuses = {
        "pending",
        "confirmed",
        "completed",
        "cancelled",
        "rescheduled"
    }

    if selected_status:

        if selected_status in valid_statuses:

            appointments = appointments.filter(
                status=selected_status
            )

        else:

            filter_errors.append("Invalid appointment status.")
            selected_status = ""

    if selected_employee:

        valid_employee = (
            selected_employee.isascii()
            and selected_employee.isdigit()
            and len(selected_employee) <= 19
        )

        if valid_employee:

            employee_id = int(selected_employee)

            if (
                0 < employee_id <= 9223372036854775807
                and employees.filter(pk=employee_id).exists()
            ):

                appointments = appointments.filter(
                    stylist_id=employee_id
                )

                selected_employee = str(employee_id)

            else:

                filter_errors.append(
                    "Selected employee does not exist."
                )

                selected_employee = ""

        else:

            filter_errors.append("Invalid employee selection.")
            selected_employee = ""

    parsed_from_date = None
    parsed_to_date = None

    if from_date:

        try:

            parsed_from_date = date.fromisoformat(from_date)

            if parsed_from_date.isoformat() != from_date:
                raise ValueError

        except ValueError:

            parsed_from_date = None
            filter_errors.append("Invalid From Date.")
            from_date = ""

    if to_date:

        try:

            parsed_to_date = date.fromisoformat(to_date)

            if parsed_to_date.isoformat() != to_date:
                raise ValueError

        except ValueError:

            parsed_to_date = None
            filter_errors.append("Invalid To Date.")
            to_date = ""

    if (
        parsed_from_date
        and parsed_to_date
        and parsed_from_date > parsed_to_date
    ):

        filter_errors.append(
            "From Date cannot be later than To Date."
        )

    else:

        if parsed_from_date:

            appointments = appointments.filter(
                appointment_date__gte=parsed_from_date
            )

        if parsed_to_date:

            appointments = appointments.filter(
                appointment_date__lte=parsed_to_date
            )

    sort_options = {
        "newest": ("-created_at", "-id"),
        "oldest": ("created_at", "id"),
        "upcoming": (
            "appointment_date",
            "appointment_time",
            "id"
        ),
        "amount_high": ("-total_amount", "-id"),
        "amount_low": ("total_amount", "id")
    }

    if selected_sort not in sort_options:
        selected_sort = "newest"

    appointments = appointments.order_by(
        *sort_options[selected_sort]
    )

    if filter_errors:

        for error in filter_errors:
            messages.error(request, error)

        appointments = appointments.none()

    paginator = Paginator(appointments, 10)

    page_number = request.GET.get("page", 1)

    page_obj = paginator.get_page(page_number)

    filter_parameters = {
        "search": search,
        "status": selected_status,
        "employee": selected_employee,
        "from_date": from_date,
        "to_date": to_date,
        "sort": selected_sort
    }

    filter_query = urlencode({
        key: value
        for key, value in filter_parameters.items()
        if value
    })

    context = {
        "page_title": "Appointment Management",
        "admin_name": (
            request.user.get_full_name()
            or request.user.username
        ),
        "appointments": page_obj.object_list,
        "employees": employees,
        "search": search,
        "selected_status": selected_status,
        "selected_employee": selected_employee,
        "from_date": from_date,
        "to_date": to_date,
        "selected_sort": selected_sort,
        "page_obj": page_obj,
        "filter_query": filter_query,
        **appointment_stats
    }

    return render(request, "dashboard/appointments.html", context)


@never_cache
@staff_member_required(login_url="dashboard:login")
@require_http_methods(["GET"])
def admin_appointment_details(request, booking_id):

    from django.http import JsonResponse

    try:

        appointment = (
            Appointment.objects
            .select_related("customer", "stylist", "payment")
            .prefetch_related("appointment_services__service")
            .get(booking_id=booking_id)
        )

    except Appointment.DoesNotExist:

        return JsonResponse({
            "success": False,
            "message": "Appointment not found."
        }, status=404)

    services = []

    for item in appointment.appointment_services.all():

        services.append({
            "name": item.service.name,
            "price": str(item.service_price),
            "duration": item.service_duration
        })

    payment = getattr(appointment, "payment", None)

    payment_details = {
        "method": (
            payment.get_payment_method_display()
            if payment else "Not available"
        ),
        "status": (
            payment.get_status_display()
            if payment else "Not available"
        ),
        "transaction_id": (
            payment.transaction_id or ""
            if payment else ""
        ),
        "service_amount": str(appointment.service_amount),
        "booking_fee": str(appointment.booking_fee),
        "total_amount": str(appointment.total_amount)
    }

    data = {
        "booking_id": appointment.booking_id,
        "customer": {
            "full_name": appointment.customer.full_name,
            "email": appointment.customer.email,
            "phone": appointment.customer.phone,
            "country_code": appointment.customer.country_code
        },
        "employee": appointment.stylist.name,
        "appointment_date": appointment.appointment_date.strftime(
            "%d %b %Y"
        ),
        "appointment_time": appointment.appointment_time.strftime(
            "%I:%M %p"
        ),
        "end_time": appointment.end_time.strftime("%I:%M %p"),
        "duration": appointment.total_duration,
        "status": appointment.get_status_display(),
        "status_code": appointment.status,
        "suggestions": appointment.suggestions or "",
        "services": services,
        "payment": payment_details,
        "reschedule_count": appointment.reschedule_count,
        "created_at": timezone.localtime(
            appointment.created_at
        ).strftime("%d %b %Y, %I:%M %p")
    }

    return JsonResponse({
        "success": True,
        "appointment": data
    })


@never_cache
@csrf_protect
@staff_member_required(login_url="dashboard:login")
@require_POST
def admin_update_appointment_status(request, booking_id):

    import json

    from datetime import datetime
    from django.http import JsonResponse
    from django.db import transaction, OperationalError

    try:

        data = json.loads(request.body)

    except (ValueError, UnicodeDecodeError):

        return JsonResponse({
            "success": False,
            "message": "Invalid request data."
        }, status=400)

    if not isinstance(data, dict):

        return JsonResponse({
            "success": False,
            "message": "Invalid request data."
        }, status=400)

    action = data.get("action")

    if action not in ("confirm", "complete"):

        return JsonResponse({
            "success": False,
            "message": "Invalid appointment action."
        }, status=400)

    try:

        with transaction.atomic():

            appointment = (
                Appointment.objects
                .select_for_update()
                .get(booking_id=booking_id)
            )

            now = timezone.now()

            appointment_start = timezone.make_aware(
                datetime.combine(
                    appointment.appointment_date,
                    appointment.appointment_time
                ),
                timezone.get_current_timezone()
            )

            appointment_end = timezone.make_aware(
                datetime.combine(
                    appointment.appointment_date,
                    appointment.end_time
                ),
                timezone.get_current_timezone()
            )

            if action == "confirm":

                if appointment.status == "confirmed":

                    return JsonResponse({
                        "success": True,
                        "message": "Appointment is already confirmed.",
                        "status": "Confirmed"
                    })

                if appointment.status != "pending":

                    return JsonResponse({
                        "success": False,
                        "message": "Only pending appointments can be confirmed."
                    }, status=409)

                if appointment_start <= now:

                    return JsonResponse({
                        "success": False,
                        "message": "Past appointments cannot be confirmed."
                    }, status=409)

                appointment.status = "confirmed"

                success_message = (
                    "Appointment confirmed successfully."
                )

            elif action == "complete":

                if appointment.status == "completed":

                    return JsonResponse({
                        "success": True,
                        "message": "Appointment is already completed.",
                        "status": "Completed"
                    })

                if appointment.status not in (
                    "confirmed",
                    "rescheduled"
                ):

                    return JsonResponse({
                        "success": False,
                        "message": "Only confirmed or rescheduled appointments can be completed."
                    }, status=409)

                if appointment_end > now:

                    return JsonResponse({
                        "success": False,
                        "message": "The appointment has not reached its scheduled end time."
                    }, status=409)

                appointment.status = "completed"

                success_message = (
                    "Appointment completed successfully."
                )

            appointment.save(
                update_fields=[
                    "status",
                    "updated_at"
                ]
            )

            result = {
                "success": True,
                "message": success_message,
                "booking_id": appointment.booking_id,
                "status": appointment.get_status_display(),
                "status_code": appointment.status
            }

        return JsonResponse(result)

    except Appointment.DoesNotExist:

        return JsonResponse({
            "success": False,
            "message": "Appointment not found."
        }, status=404)

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database is temporarily busy. Please try again."
        }, status=503)


@never_cache
@csrf_protect
@staff_member_required(login_url="dashboard:login")
@require_POST
def admin_cancel_appointment(request, booking_id):

    from datetime import datetime
    from django.http import JsonResponse
    from django.db import transaction, OperationalError

    try:

        with transaction.atomic():

            appointment = (
                Appointment.objects
                .select_for_update()
                .get(booking_id=booking_id)
            )

            if appointment.status == "cancelled":

                return JsonResponse({
                    "success": True,
                    "message": "Appointment is already cancelled.",
                    "status": "Cancelled",
                    "status_code": "cancelled"
                })

            if appointment.status not in (
                "pending",
                "confirmed",
                "rescheduled"
            ):

                return JsonResponse({
                    "success": False,
                    "message": "This appointment cannot be cancelled."
                }, status=409)

            appointment_start = timezone.make_aware(
                datetime.combine(
                    appointment.appointment_date,
                    appointment.appointment_time
                ),
                timezone.get_current_timezone()
            )

            if appointment_start <= timezone.now():

                return JsonResponse({
                    "success": False,
                    "message": "Appointments that have already started or passed cannot be cancelled."
                }, status=409)

            payment = (
                Payment.objects
                .select_for_update()
                .filter(appointment=appointment)
                .first()
            )

            if payment and payment.status == "paid":

                return JsonResponse({
                    "success": False,
                    "message": "This appointment has a successful payment. Complete the refund process before cancelling."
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

            if payment and payment.status in (
                "pending",
                "demo_paid"
            ):

                payment.status = "cancelled"

                payment.save(
                    update_fields=[
                        "status",
                        "updated_at"
                    ]
                )

            result = {
                "success": True,
                "message": "Appointment cancelled successfully. The reserved time slot has been released.",
                "booking_id": appointment.booking_id,
                "status": appointment.get_status_display(),
                "status_code": appointment.status,
                "payment_status": (
                    payment.get_status_display()
                    if payment else "Not available"
                )
            }

        return JsonResponse(result)

    except Appointment.DoesNotExist:

        return JsonResponse({
            "success": False,
            "message": "Appointment not found."
        }, status=404)

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database is temporarily busy. Please try again."
        }, status=503)


def get_admin_reschedule_slots(appointment, selected_date):

    from datetime import datetime, time, timedelta

    current_time = timezone.localtime()

    booked_appointments = list(
        Appointment.objects.filter(
            stylist_id=appointment.stylist_id,
            appointment_date=selected_date,
            status__in=[
                "pending",
                "confirmed",
                "rescheduled",
                "completed"
            ]
        ).exclude(
            pk=appointment.pk
        ).values_list(
            "appointment_time",
            "end_time"
        )
    )

    opening = datetime.combine(
        selected_date,
        time(10, 0)
    )

    closing = datetime.combine(
        selected_date,
        time(20, 0)
    )

    slot_start = opening
    slots = []

    while slot_start < closing:

        slot_end = slot_start + timedelta(
            minutes=appointment.total_duration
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
            aware_start > current_time
            and slot_end <= closing
            and not is_original
            and appointment.stylist.is_available
        )

        if available:

            for booked_start, booked_end in booked_appointments:

                if (
                    slot_start.time() < booked_end
                    and slot_end.time() > booked_start
                ):

                    available = False
                    break

        slots.append({
            "label": slot_start.strftime("%I:%M %p"),
            "value": slot_start.strftime("%H:%M"),
            "available": available,
            "is_original": is_original
        })

        slot_start += timedelta(minutes=30)

    return slots


@never_cache
@csrf_protect
@staff_member_required(login_url="dashboard:login")
@require_http_methods(["GET", "POST"])
def admin_reschedule_appointment(request, booking_id):

    from datetime import datetime, date, timedelta
    from decimal import Decimal
    from django.shortcuts import get_object_or_404
    from django.db import transaction, OperationalError
    from .models import RescheduleHistory

    appointment = get_object_or_404(
        Appointment.objects.select_related(
            "customer",
            "stylist",
            "payment"
        ).prefetch_related("services"),
        booking_id=booking_id
    )

    today = timezone.localdate()

    allowed_statuses = (
        "pending",
        "confirmed",
        "rescheduled"
    )

    def can_reschedule(record):

        original_start = timezone.make_aware(
            datetime.combine(
                record.appointment_date,
                record.appointment_time
            ),
            timezone.get_current_timezone()
        )

        return (
            record.status in allowed_statuses
            and original_start > timezone.now()
            and record.stylist.is_available
        )

    if not can_reschedule(appointment):

        messages.error(
            request,
            "This appointment cannot be rescheduled."
        )

        return redirect("dashboard:appointments")

    date_value = (
        request.POST.get("date", "")
        if request.method == "POST"
        else request.GET.get(
            "date",
            appointment.appointment_date.isoformat()
        )
    )

    error = ""

    reason = request.POST.get("reason", "").strip()

    selected_time = request.POST.get("time", "").strip()

    try:

        selected_date = date.fromisoformat(date_value)

        if selected_date.isoformat() != date_value:
            raise ValueError

        if selected_date < today:
            raise ValueError

    except ValueError:

        selected_date = today

        error = (
            "Please select a valid current or future date."
        )

    if request.method == "POST" and not error:

        if len(reason) > 1000:

            error = "Reason cannot exceed 1000 characters."

        if not selected_time:

            error = "Please select an available time slot."

        if not error:

            try:

                with transaction.atomic():

                    locked_appointment = (
                        Appointment.objects
                        .select_for_update()
                        .select_related("stylist")
                        .get(pk=appointment.pk)
                    )

                    if not can_reschedule(locked_appointment):

                        raise ValueError(
                            "This appointment is no longer eligible for rescheduling."
                        )

                    available_slots = get_admin_reschedule_slots(
                        locked_appointment,
                        selected_date
                    )

                    valid_slot = next(
                        (
                            slot for slot in available_slots
                            if slot["value"] == selected_time
                            and slot["available"]
                        ),
                        None
                    )

                    if valid_slot is None:

                        raise ValueError(
                            "The selected time slot is no longer available."
                        )

                    new_time = datetime.strptime(
                        selected_time,
                        "%H:%M"
                    ).time()

                    new_end = (
                        datetime.combine(
                            selected_date,
                            new_time
                        )
                        + timedelta(
                            minutes=locked_appointment.total_duration
                        )
                    ).time()

                    previous_date = (
                        locked_appointment.appointment_date
                    )

                    previous_time = (
                        locked_appointment.appointment_time
                    )

                    locked_appointment.appointment_date = (
                        selected_date
                    )

                    locked_appointment.appointment_time = new_time

                    locked_appointment.end_time = new_end

                    locked_appointment.status = "rescheduled"

                    locked_appointment.rescheduled_at = timezone.now()

                    locked_appointment.reschedule_count += 1

                    locked_appointment.save(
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
                        appointment=locked_appointment,
                        previous_date=previous_date,
                        previous_time=previous_time,
                        new_date=selected_date,
                        new_time=new_time,
                        additional_charges=Decimal("0.00"),
                        reason=reason
                    )

                messages.success(
                    request,
                    "Appointment rescheduled successfully."
                )

                return redirect("dashboard:appointments")

            except ValueError as exc:

                error = str(exc)

            except OperationalError:

                error = (
                    "Database is temporarily busy. Please try again."
                )

            except Appointment.DoesNotExist:

                messages.error(
                    request,
                    "Appointment not found."
                )

                return redirect("dashboard:appointments")

    appointment.refresh_from_db()

    if not can_reschedule(appointment):

        messages.error(
            request,
            "This appointment is no longer eligible for rescheduling."
        )

        return redirect("dashboard:appointments")

    slots = get_admin_reschedule_slots(
        appointment,
        selected_date
    )

    context = {
        "page_title": "Reschedule Appointment",
        "appointment": appointment,
        "selected_date": selected_date.isoformat(),
        "today": today.isoformat(),
        "slots": slots,
        "selected_time": selected_time,
        "reason": reason,
        "error": error
    }

    return render(
        request,
        "dashboard/reschedule.html",
        context
    )


@never_cache
@staff_member_required(login_url="dashboard:login")
@require_http_methods(["GET"])
def admin_export_appointments(request):

    import csv

    from datetime import date
    from django.http import HttpResponse

    appointments = (
        Appointment.objects
        .select_related("customer", "stylist", "payment")
        .prefetch_related("appointment_services__service")
    )

    search = request.GET.get("search", "").strip()[:150]
    selected_status = request.GET.get("status", "").strip()
    selected_employee = request.GET.get("employee", "").strip()
    from_date = request.GET.get("from_date", "").strip()
    to_date = request.GET.get("to_date", "").strip()
    selected_sort = request.GET.get("sort", "newest").strip()

    if search:

        appointments = appointments.filter(
            Q(booking_id__icontains=search)
            | Q(customer__full_name__icontains=search)
            | Q(customer__phone__icontains=search)
            | Q(customer__email__icontains=search)
        )

    valid_statuses = {
        "pending",
        "confirmed",
        "completed",
        "cancelled",
        "rescheduled"
    }

    if selected_status:

        if selected_status not in valid_statuses:

            return HttpResponse(
                "Invalid appointment status.",
                status=400
            )

        appointments = appointments.filter(
            status=selected_status
        )

    if selected_employee:

        if not (
            selected_employee.isascii()
            and selected_employee.isdigit()
            and len(selected_employee) <= 19
        ):

            return HttpResponse(
                "Invalid employee selection.",
                status=400
            )

        employee_id = int(selected_employee)

        if not 0 < employee_id <= 9223372036854775807:

            return HttpResponse(
                "Invalid employee selection.",
                status=400
            )

        if not Stylist.objects.filter(pk=employee_id).exists():

            return HttpResponse(
                "Employee not found.",
                status=400
            )

        appointments = appointments.filter(
            stylist_id=employee_id
        )

    parsed_from_date = None
    parsed_to_date = None

    try:

        if from_date:

            parsed_from_date = date.fromisoformat(from_date)

            if parsed_from_date.isoformat() != from_date:
                raise ValueError

        if to_date:

            parsed_to_date = date.fromisoformat(to_date)

            if parsed_to_date.isoformat() != to_date:
                raise ValueError

    except ValueError:

        return HttpResponse(
            "Invalid date filter.",
            status=400
        )

    if (
        parsed_from_date
        and parsed_to_date
        and parsed_from_date > parsed_to_date
    ):

        return HttpResponse(
            "From Date cannot be later than To Date.",
            status=400
        )

    if parsed_from_date:

        appointments = appointments.filter(
            appointment_date__gte=parsed_from_date
        )

    if parsed_to_date:

        appointments = appointments.filter(
            appointment_date__lte=parsed_to_date
        )

    sort_options = {
        "newest": ("-created_at", "-id"),
        "oldest": ("created_at", "id"),
        "upcoming": (
            "appointment_date",
            "appointment_time",
            "id"
        ),
        "amount_high": ("-total_amount", "-id"),
        "amount_low": ("total_amount", "id")
    }

    appointments = appointments.order_by(
        *sort_options.get(
            selected_sort,
            sort_options["newest"]
        )
    )

    def safe_csv(value):

        if value is None:
            return ""

        value = str(value)

        if (
            value.startswith(("\t", "\r", "\n"))
            or value.lstrip().startswith(
                ("=", "+", "-", "@", "＝", "＋", "－", "＠")
            )
        ):

            return "'" + value

        return value

    filename = (
        "SalonEase_Appointments_"
        + timezone.localdate().isoformat()
        + ".csv"
    )

    response = HttpResponse(
        content_type="text/csv; charset=utf-8"
    )

    response["Content-Disposition"] = (
        f'attachment; filename="{filename}"'
    )

    response["X-Content-Type-Options"] = "nosniff"

    response.write("\ufeff")

    writer = csv.writer(
        response,
        quoting=csv.QUOTE_ALL
    )

    writer.writerow([
        "Booking ID",
        "Customer Name",
        "Email",
        "Phone Number",
        "Selected Services",
        "Employee",
        "Appointment Date",
        "Start Time",
        "End Time",
        "Duration (Minutes)",
        "Service Amount (INR)",
        "Booking Fee (INR)",
        "Total Amount (INR)",
        "Payment Method",
        "Payment Status",
        "Transaction ID",
        "Appointment Status",
        "Reschedule Count",
        "Customer Suggestions",
        "Booked On",
        "Cancelled On",
        "Rescheduled On"
    ])

    for appointment in appointments.iterator(chunk_size=500):

        payment = getattr(
            appointment,
            "payment",
            None
        )

        services = ", ".join(
            item.service.name
            for item in appointment.appointment_services.all()
        )

        phone_number = (
            appointment.customer.country_code
            + " "
            + appointment.customer.phone
        )

        writer.writerow([
            safe_csv(appointment.booking_id),
            safe_csv(appointment.customer.full_name),
            safe_csv(appointment.customer.email),
            safe_csv(phone_number),
            safe_csv(services),
            safe_csv(appointment.stylist.name),
            appointment.appointment_date.strftime("%Y-%m-%d"),
            appointment.appointment_time.strftime("%I:%M %p"),
            appointment.end_time.strftime("%I:%M %p"),
            appointment.total_duration,
            appointment.service_amount,
            appointment.booking_fee,
            appointment.total_amount,
            safe_csv(
                payment.get_payment_method_display()
                if payment else "Not available"
            ),
            safe_csv(
                payment.get_status_display()
                if payment else "Not available"
            ),
            safe_csv(
                payment.transaction_id
                if payment else ""
            ),
            safe_csv(appointment.get_status_display()),
            appointment.reschedule_count,
            safe_csv(appointment.suggestions),
            timezone.localtime(
                appointment.created_at
            ).strftime("%Y-%m-%d %I:%M %p"),
            timezone.localtime(
                appointment.cancelled_at
            ).strftime(
                "%Y-%m-%d %I:%M %p"
            ) if appointment.cancelled_at else "",
            timezone.localtime(
                appointment.rescheduled_at
            ).strftime(
                "%Y-%m-%d %I:%M %p"
            ) if appointment.rescheduled_at else ""
        ])

    return response


@never_cache
@staff_member_required(login_url="dashboard:login")
@require_http_methods(["GET"])
def admin_services(request):

    admin_name = (
        request.user.get_full_name()
        or request.user.username
    )

    service_statistics = Service.objects.aggregate(
        total_services=Count("id"),
        active_services=Count(
            "id",
            filter=Q(is_active=True)
        ),
        inactive_services=Count(
            "id",
            filter=Q(is_active=False)
        ),
        average_price=Avg("price")
    )

    total_services = service_statistics["total_services"]

    active_services = service_statistics["active_services"]

    inactive_services = service_statistics["inactive_services"]

    average_price = (
        service_statistics["average_price"]
        or Decimal("0.00")
    )

    services = Service.objects.all()

    search = request.GET.get("search", "").strip()[:150]

    selected_status = request.GET.get("status", "").strip()

    selected_sort = request.GET.get("sort", "newest").strip()

    if search:

        services = services.filter(
            Q(name__icontains=search)
            | Q(description__icontains=search)
        )

    if selected_status == "active":

        services = services.filter(is_active=True)

    elif selected_status == "inactive":

        services = services.filter(is_active=False)

    else:

        selected_status = ""

    sort_options = {
        "newest": ("-created_at", "-id"),
        "oldest": ("created_at", "id"),
        "name": ("name", "id"),
        "price_low": ("price", "id"),
        "price_high": ("-price", "id"),
        "duration": ("duration", "id")
    }

    if selected_sort not in sort_options:

        selected_sort = "newest"

    services = services.order_by(
        *sort_options[selected_sort]
    )

    context = {
        "page_title": "Service Management",
        "admin_name": admin_name,
        "total_services": total_services,
        "active_services": active_services,
        "inactive_services": inactive_services,
        "average_price": average_price,
        "services": services,
        "search": search,
        "selected_status": selected_status,
        "selected_sort": selected_sort
    }

    return render(
        request,
        "dashboard/services.html",
        context
    )


@never_cache
@csrf_protect
@staff_member_required(login_url="dashboard:login")
@require_POST
def admin_add_service(request):

    from django.http import JsonResponse
    from django.core.exceptions import ValidationError
    from django.db import transaction, IntegrityError, OperationalError
    from decimal import Decimal, InvalidOperation
    import re

    name = request.POST.get("name", "").strip()

    description = request.POST.get("description", "").strip()

    price_value = request.POST.get("price", "").strip()

    duration_value = request.POST.get("duration", "").strip()

    is_active = request.POST.get("is_active") == "true"

    max_name_length = Service._meta.get_field("name").max_length

    if len(name) < 2 or len(name) > min(150, max_name_length):

        return JsonResponse({
            "success": False,
            "message": "Please enter a valid service name."
        }, status=400)

    if len(description) > 2000:

        return JsonResponse({
            "success": False,
            "message": "Description cannot exceed 2000 characters."
        }, status=400)

    try:

        if not re.fullmatch(
            r"[0-9]+(\.[0-9]{1,2})?",
            price_value
        ):

            raise InvalidOperation

        price = Decimal(price_value)

        if not price.is_finite() or price <= 0:

            raise InvalidOperation

    except InvalidOperation:

        return JsonResponse({
            "success": False,
            "message": "Please enter a valid service price."
        }, status=400)

    try:

        duration = int(duration_value)

        if not 1 <= duration <= 600:

            raise ValueError

    except ValueError:

        return JsonResponse({
            "success": False,
            "message": "Duration must be between 1 and 600 minutes."
        }, status=400)

    if request.FILES:

        return JsonResponse({
            "success": False,
            "message": "Image upload will be available in a later step."
        }, status=400)

    try:

        with transaction.atomic():

            if Service.objects.filter(
                name__iexact=name
            ).exists():

                return JsonResponse({
                    "success": False,
                    "message": "A service with this name already exists."
                }, status=409)

            service = Service(
                name=name,
                description=description,
                price=price,
                duration=duration,
                image="",
                is_active=is_active
            )

            service.full_clean()

            service.save()

        return JsonResponse({
            "success": True,
            "message": "New service added successfully.",
            "service": {
                "id": service.id,
                "name": service.name,
                "description": service.description,
                "price": str(service.price),
                "duration": service.duration,
                "is_active": service.is_active
            }
        }, status=201)

    except ValidationError as error:

        return JsonResponse({
            "success": False,
            "message": " ".join(error.messages)
        }, status=400)

    except IntegrityError:

        return JsonResponse({
            "success": False,
            "message": "Service could not be saved. Check for duplicate names."
        }, status=409)

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database is temporarily busy. Please try again."
        }, status=503)


@never_cache
@staff_member_required(login_url="dashboard:login")
@require_http_methods(["GET"])
def admin_service_details(request, service_id):

    from django.http import JsonResponse
    from django.templatetags.static import static

    try:

        service = Service.objects.get(pk=service_id)

    except Service.DoesNotExist:

        return JsonResponse({
            "success": False,
            "message": "Service not found."
        }, status=404)

    service_data = {
        "id": service.id,
        "name": service.name,
        "description": service.description or "",
        "price": str(service.price),
        "duration": service.duration,
        "image": (
            static(service.image)
            if service.image else ""
        ),
        "is_active": service.is_active,
        "created_at": timezone.localtime(
            service.created_at
        ).strftime("%d %b %Y, %I:%M %p"),
        "updated_at": timezone.localtime(
            service.updated_at
        ).strftime("%d %b %Y, %I:%M %p")
    }

    return JsonResponse({
        "success": True,
        "service": service_data
    })
@never_cache
@csrf_protect
@staff_member_required(login_url="dashboard:login")
@require_POST
def admin_update_service(request, service_id):

    from django.http import JsonResponse
    from django.core.exceptions import ValidationError
    from django.db import transaction, IntegrityError, OperationalError
    from decimal import Decimal, InvalidOperation
    import re

    name = request.POST.get("name", "").strip()

    description = request.POST.get("description", "").strip()

    price_value = request.POST.get("price", "").strip()

    duration_value = request.POST.get("duration", "").strip()

    max_name_length = Service._meta.get_field("name").max_length

    if len(name) < 2 or len(name) > min(150, max_name_length):

        return JsonResponse({
            "success": False,
            "message": "Please enter a valid service name."
        }, status=400)

    if len(description) > 2000:

        return JsonResponse({
            "success": False,
            "message": "Description cannot exceed 2000 characters."
        }, status=400)

    try:

        if not re.fullmatch(
            r"[0-9]+(\.[0-9]{1,2})?",
            price_value
        ):

            raise InvalidOperation

        price = Decimal(price_value)

        if not price.is_finite() or price <= 0:

            raise InvalidOperation

    except InvalidOperation:

        return JsonResponse({
            "success": False,
            "message": "Please enter a valid service price."
        }, status=400)

    try:

        duration = int(duration_value)

        if not 1 <= duration <= 600:

            raise ValueError

    except ValueError:

        return JsonResponse({
            "success": False,
            "message": "Duration must be between 1 and 600 minutes."
        }, status=400)

    if request.FILES:

        return JsonResponse({
            "success": False,
            "message": "Image uploading will be available in the next step."
        }, status=400)

    try:

        with transaction.atomic():

            service = (
                Service.objects
                .select_for_update()
                .get(pk=service_id)
            )

            duplicate_service = (
                Service.objects
                .filter(name__iexact=name)
                .exclude(pk=service_id)
                .exists()
            )

            if duplicate_service:

                return JsonResponse({
                    "success": False,
                    "message": "A service with this name already exists."
                }, status=409)

            service.name = name

            service.description = description

            service.price = price

            service.duration = duration

            service.full_clean()

            service.save(
                update_fields=[
                    "name",
                    "description",
                    "price",
                    "duration",
                    "updated_at"
                ]
            )

            service_data = {
                "id": service.id,
                "name": service.name,
                "description": service.description,
                "price": str(service.price),
                "duration": service.duration,
                "is_active": service.is_active
            }

        return JsonResponse({
            "success": True,
            "message": "Service updated successfully.",
            "service": service_data
        })

    except Service.DoesNotExist:

        return JsonResponse({
            "success": False,
            "message": "Service not found."
        }, status=404)

    except ValidationError as error:

        return JsonResponse({
            "success": False,
            "message": " ".join(error.messages)
        }, status=400)

    except IntegrityError:

        return JsonResponse({
            "success": False,
            "message": "Unable to update service. Check for duplicate names."
        }, status=409)

    except OperationalError:

        return JsonResponse({
            "success": False,
            "message": "Database is temporarily busy. Please try again."
        }, status=503)