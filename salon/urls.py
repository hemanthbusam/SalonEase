
from django.urls import path
from . import views
from . import api_views

urlpatterns = [

    path('', views.home, name='home'),

    path('services/', views.services, name='services'),

    path('stylists/', views.stylists, name='stylists'),

    path('slots/', views.slots, name='slots'),

    path('customer/', views.customer, name='customer'),

    path('payment/', views.payment, name='payment'),

    path('confirmation/', views.confirmation, name='confirmation'),

    path('my-booking/', views.my_booking, name='my_booking'),

    path('reschedule/', views.reschedule, name='reschedule'),

    path('api/services/', api_views.get_services, name='api_services'),

    path('api/stylists/', api_views.get_stylists, name='api_stylists'),

    path('api/slots/', api_views.get_slots, name='api_slots'),

    path('api/bookings/', api_views.create_booking, name='api_bookings'),

    path('api/bookings/latest/', api_views.get_booking, name='api_latest_booking'),

    path('api/bookings/<str:booking_id>/', api_views.get_booking, name='api_get_booking'),

    path('api/bookings/<str:booking_id>/cancel/', api_views.cancel_booking, name='api_cancel_booking'),

    path('api/bookings/<str:booking_id>/reschedule/', api_views.reschedule_booking, name='api_reschedule_booking'),

    path('api/bookings/<str:booking_id>/reschedule-slots/', api_views.get_reschedule_slots, name='api_reschedule_slots'),

]
