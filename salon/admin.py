from django.contrib import admin
from django.utils.html import format_html

from .models import (
    Customer,
    Service,
    Stylist,
    Appointment,
    AppointmentService,
    Payment,
    RescheduleHistory
)


admin.site.site_header = "SalonEase Administration"
admin.site.site_title = "SalonEase Admin"
admin.site.index_title = "SalonEase Management Dashboard"


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "full_name",
        "email",
        "phone",
        "created_at"
    )

    search_fields = (
        "full_name",
        "email",
        "phone"
    )

    list_filter = ("created_at",)

    readonly_fields = ("created_at",)

    list_per_page = 20


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "image_thumbnail",
        "name",
        "price",
        "duration",
        "is_active"
    )

    search_fields = (
        "name",
        "description"
    )

    list_filter = ("is_active",)

    list_editable = (
        "price",
        "duration",
        "is_active"
    )

    readonly_fields = (
        "image_preview",
        "created_at",
        "updated_at"
    )

    fieldsets = (

        (
            "Service Information",
            {
                "fields": (
                    "name",
                    "description",
                    "price",
                    "duration",
                    "is_active"
                )
            }
        ),

        (
            "Service Image",
            {
                "fields": (
                    "image",
                    "image_preview"
                )
            }
        ),

        (
            "Additional Information",
            {
                "fields": (
                    "created_at",
                    "updated_at"
                ),
                "classes": ("collapse",)
            }
        ),

    )

    list_per_page = 20

    @admin.display(description="Image")
    def image_thumbnail(self, obj):

        if obj.image:

            return format_html(
                '<img src="{}" width="60" height="60" '
                'style="object-fit:cover; border-radius:8px;" />',
                obj.image.url
            )

        return "No image"

    @admin.display(description="Image Preview")
    def image_preview(self, obj):

        if obj and obj.image:

            return format_html(
                '<img src="{}" '
                'style="max-width:300px; max-height:200px; '
                'object-fit:contain; border-radius:10px;" />',
                obj.image.url
            )

        return "No image uploaded"


@admin.register(Stylist)
class StylistAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "image_thumbnail",
        "name",
        "specialization",
        "experience",
        "rating",
        "is_available"
    )

    search_fields = (
        "name",
        "specialization",
        "email",
        "phone"
    )

    list_filter = (
        "is_available",
        "specialization"
    )

    list_editable = ("is_available",)

    filter_horizontal = ("services",)

    readonly_fields = (
        "image_preview",
        "created_at"
    )

    fieldsets = (

        (
            "Stylist Information",
            {
                "fields": (
                    "name",
                    "specialization",
                    "experience",
                    "rating",
                    "is_available"
                )
            }
        ),

        (
            "Contact Information",
            {
                "fields": (
                    "email",
                    "phone"
                )
            }
        ),

        (
            "Stylist Profile Image",
            {
                "fields": (
                    "image",
                    "image_preview"
                )
            }
        ),

        (
            "Assigned Services",
            {
                "fields": (
                    "services",
                )
            }
        ),

        (
            "Additional Information",
            {
                "fields": (
                    "created_at",
                ),
                "classes": ("collapse",)
            }
        ),

    )

    list_per_page = 20

    @admin.display(description="Photo")
    def image_thumbnail(self, obj):

        if obj.image:

            return format_html(
                '<img src="{}" alt="{}" '
                'width="60" height="60" '
                'style="object-fit:cover; '
                'border-radius:50%; '
                'border:2px solid #df507c;" />',
                obj.image.url,
                obj.name
            )

        return format_html(
            '<span style="display:inline-flex; '
            'align-items:center; '
            'justify-content:center; '
            'width:60px; height:60px; '
            'border-radius:50%; '
            'background:#fff0f4; '
            'color:#df507c; '
            'font-size:25px;">{}</span>',
            "👤"
        )

    @admin.display(description="Profile Image Preview")
    def image_preview(self, obj):

        if obj and obj.image:

            return format_html(
                '<img src="{}" alt="{}" '
                'width="180" height="180" '
                'style="object-fit:cover; '
                'border-radius:50%; '
                'border:3px solid #df507c;" />',
                obj.image.url,
                obj.name
            )

        return "No profile image uploaded"


class AppointmentServiceInline(admin.TabularInline):

    model = AppointmentService

    extra = 0

    can_delete = False

    readonly_fields = (
        "service",
        "service_price",
        "service_duration"
    )

    def has_add_permission(self, request, obj=None):

        return False


class PaymentInline(admin.StackedInline):

    model = Payment

    extra = 0

    can_delete = False

    readonly_fields = (
        "payment_method",
        "amount",
        "status",
        "transaction_id",
        "paid_at",
        "created_at",
        "updated_at"
    )

    def has_add_permission(self, request, obj=None):

        return False


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):

    list_display = (
        "booking_id",
        "customer",
        "stylist",
        "appointment_date",
        "appointment_time",
        "total_amount",
        "status"
    )

    search_fields = (
        "booking_id",
        "customer__full_name",
        "customer__email",
        "customer__phone",
        "stylist__name"
    )

    list_filter = (
        "status",
        "appointment_date",
        "stylist"
    )

    readonly_fields = (
        "booking_id",
        "customer",
        "stylist",
        "appointment_date",
        "appointment_time",
        "end_time",
        "total_duration",
        "service_amount",
        "booking_fee",
        "total_amount",
        "suggestions",
        "status",
        "reschedule_count",
        "cancelled_at",
        "rescheduled_at",
        "created_at",
        "updated_at"
    )

    inlines = [
        AppointmentServiceInline,
        PaymentInline
    ]

    date_hierarchy = "appointment_date"

    list_per_page = 20

    def has_add_permission(self, request):

        return False

    def has_delete_permission(self, request, obj=None):

        return False


@admin.register(AppointmentService)
class AppointmentServiceAdmin(admin.ModelAdmin):

    list_display = (
        "appointment",
        "service",
        "service_price",
        "service_duration"
    )

    search_fields = (
        "appointment__booking_id",
        "service__name"
    )

    readonly_fields = (
        "appointment",
        "service",
        "service_price",
        "service_duration"
    )

    def has_add_permission(self, request):

        return False

    def has_delete_permission(self, request, obj=None):

        return False


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):

    list_display = (
        "appointment",
        "payment_method",
        "amount",
        "status",
        "transaction_id",
        "created_at"
    )

    search_fields = (
        "appointment__booking_id",
        "appointment__customer__full_name",
        "transaction_id"
    )

    list_filter = (
        "payment_method",
        "status",
        "created_at"
    )

    readonly_fields = (
        "appointment",
        "payment_method",
        "amount",
        "status",
        "transaction_id",
        "paid_at",
        "created_at",
        "updated_at"
    )

    list_per_page = 20

    def has_add_permission(self, request):

        return False

    def has_delete_permission(self, request, obj=None):

        return False


@admin.register(RescheduleHistory)
class RescheduleHistoryAdmin(admin.ModelAdmin):

    list_display = (
        "appointment",
        "previous_date",
        "previous_time",
        "new_date",
        "new_time",
        "additional_charges",
        "rescheduled_at"
    )

    search_fields = (
        "appointment__booking_id",
        "appointment__customer__full_name"
    )

    list_filter = (
        "previous_date",
        "new_date",
        "rescheduled_at"
    )

    readonly_fields = (
        "appointment",
        "previous_date",
        "previous_time",
        "new_date",
        "new_time",
        "additional_charges",
        "reason",
        "rescheduled_at"
    )

    list_per_page = 20

    def has_add_permission(self, request):

        return False

    def has_delete_permission(self, request, obj=None):

        return False