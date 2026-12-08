import uuid

from django.db import models
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
    RegexValidator
)
from django.utils import timezone


def generate_booking_id():

    date = timezone.localdate().strftime("%Y%m%d")

    unique_id = uuid.uuid4().hex[:12].upper()

    return f"SE{date}-{unique_id}"


class Customer(models.Model):

    full_name = models.CharField(max_length=100)

    email = models.EmailField()

    phone = models.CharField(
        max_length=10,
        validators=[
            RegexValidator(
                regex=r"^[6-9][0-9]{9}$",
                message="Enter a valid mobile number."
            )
        ]
    )

    country_code = models.CharField(
        max_length=5,
        default="+91"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        ordering = ["-created_at"]

    def __str__(self):

        return self.full_name


class Service(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True
    )

    description = models.TextField(blank=True)

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    duration = models.PositiveIntegerField(
        help_text="Duration in minutes",
        validators=[MinValueValidator(1)]
    )

    image = models.ImageField(
        upload_to="services/",
        max_length=255,
        blank=True,
        null=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        ordering = ["name"]

    def __str__(self):

        return self.name


class Stylist(models.Model):

    name = models.CharField(max_length=100)

    specialization = models.CharField(
        max_length=150
    )

    experience = models.PositiveIntegerField(
        default=0,
        help_text="Experience in years"
    )

    rating = models.DecimalField(
        max_digits=2,
        decimal_places=1,
        default=0,
        validators=[
            MinValueValidator(0),
            MaxValueValidator(5)
        ]
    )

    email = models.EmailField(blank=True)

    phone = models.CharField(
        max_length=15,
        blank=True
    )

    image = models.ImageField(
        upload_to="stylists/",
        max_length=255,
        blank=True,
        null=True
    )

    services = models.ManyToManyField(
        Service,
        related_name="stylists",
        blank=True
    )

    is_available = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        ordering = ["name"]

    def __str__(self):

        return self.name


class Appointment(models.Model):

    STATUS_CHOICES = [

        ("pending", "Pending"),

        ("confirmed", "Confirmed"),

        ("rescheduled", "Rescheduled"),

        ("cancelled", "Cancelled"),

        ("completed", "Completed"),

    ]

    booking_id = models.CharField(
        max_length=40,
        unique=True,
        default=generate_booking_id,
        editable=False
    )

    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="appointments"
    )

    stylist = models.ForeignKey(
        Stylist,
        on_delete=models.PROTECT,
        related_name="appointments"
    )

    services = models.ManyToManyField(
        Service,
        through="AppointmentService",
        related_name="appointments"
    )

    appointment_date = models.DateField()

    appointment_time = models.TimeField()

    end_time = models.TimeField()

    total_duration = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    service_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    booking_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    suggestions = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    reschedule_count = models.PositiveIntegerField(
        default=0
    )

    cancelled_at = models.DateTimeField(
        null=True,
        blank=True
    )

    rescheduled_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        ordering = ["-created_at"]

        indexes = [

            models.Index(
                fields=[
                    "stylist",
                    "appointment_date",
                    "status"
                ]
            ),

        ]

        constraints = [

            models.CheckConstraint(
                condition=models.Q(
                    end_time__gt=models.F(
                        "appointment_time"
                    )
                ),
                name="valid_appointment_time"
            ),

        ]

    def __str__(self):

        return f"{self.booking_id} - {self.customer.full_name}"


class AppointmentService(models.Model):

    appointment = models.ForeignKey(
        Appointment,
        on_delete=models.CASCADE,
        related_name="appointment_services"
    )

    service = models.ForeignKey(
        Service,
        on_delete=models.PROTECT,
        related_name="service_bookings"
    )

    service_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    service_duration = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    class Meta:

        constraints = [

            models.UniqueConstraint(
                fields=["appointment", "service"],
                name="unique_appointment_service"
            ),

        ]

    def __str__(self):

        return f"{self.appointment.booking_id} - {self.service.name}"


class Payment(models.Model):

    METHOD_CHOICES = [

        ("upi", "UPI"),

        ("card", "Card"),

        ("pay_at_salon", "Pay at Salon"),

    ]

    STATUS_CHOICES = [

        ("pending", "Pending"),

        ("demo_paid", "Demo Paid"),

        ("paid", "Paid"),

        ("failed", "Failed"),

        ("refunded", "Refunded"),

        ("cancelled", "Cancelled"),

    ]

    appointment = models.OneToOneField(
        Appointment,
        on_delete=models.PROTECT,
        related_name="payment"
    )

    payment_method = models.CharField(
        max_length=20,
        choices=METHOD_CHOICES
    )

    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    transaction_id = models.CharField(
        max_length=150,
        unique=True,
        null=True,
        blank=True
    )

    paid_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):

        return f"{self.appointment.booking_id} - {self.status}"


class RescheduleHistory(models.Model):

    appointment = models.ForeignKey(
        Appointment,
        on_delete=models.CASCADE,
        related_name="reschedule_history"
    )

    previous_date = models.DateField()

    previous_time = models.TimeField()

    new_date = models.DateField()

    new_time = models.TimeField()

    additional_charges = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    reason = models.TextField(blank=True)

    rescheduled_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        ordering = ["-rescheduled_at"]

    def __str__(self):

        return f"{self.appointment.booking_id} - Rescheduled"