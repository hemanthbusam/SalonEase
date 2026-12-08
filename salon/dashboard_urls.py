from django.urls import path
from . import dashboard_views

app_name = "dashboard"

urlpatterns = [

    path(
        "",
        dashboard_views.admin_dashboard,
        name="index"
    ),

    path(
        "login/",
        dashboard_views.admin_login,
        name="login"
    ),

    path(
        "logout/",
        dashboard_views.admin_logout,
        name="logout"
    ),

    path(
        "appointments/",
        dashboard_views.admin_appointments,
        name="appointments"
    ),

    path(
        "appointments/export/",
        dashboard_views.admin_export_appointments,
        name="appointment_export"
    ),

    path(
        "appointments/<str:booking_id>/details/",
        dashboard_views.admin_appointment_details,
        name="appointment_details"
    ),

    path(
        "appointments/<str:booking_id>/update-status/",
        dashboard_views.admin_update_appointment_status,
        name="appointment_update_status"
    ),

    path(
        "appointments/<str:booking_id>/cancel/",
        dashboard_views.admin_cancel_appointment,
        name="appointment_cancel"
    ),

    path(
        "appointments/<str:booking_id>/reschedule/",
        dashboard_views.admin_reschedule_appointment,
        name="appointment_reschedule"
    ),

    path(
        "services/",
        dashboard_views.admin_services,
        name="services"
    ),

    path(
        "services/add/",
        dashboard_views.admin_add_service,
        name="service_add"
    ),

    path(
        "services/<int:service_id>/details/",
        dashboard_views.admin_service_details,
        name="service_details"
    ),

    path(
        "services/<int:service_id>/edit/",
        dashboard_views.admin_update_service,
        name="service_update"
    ),

]