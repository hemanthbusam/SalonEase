
from django.shortcuts import render

from .models import Service


def home(request):
    return render(request, 'home.html')


def services(request):

    service_list = Service.objects.filter(
        is_active=True
    ).order_by("name")

    context = {
        "services": service_list
    }

    return render(request, 'services.html', context)


def stylists(request):
    return render(request, 'stylists.html')


def slots(request):
    return render(request, 'slots.html')


def customer(request):
    return render(request, 'customer.html')


def payment(request):
    return render(request, 'payment.html')


def confirmation(request):
    return render(request, 'confirmation.html')


def my_booking(request):
    return render(request, 'my_booking.html')


def reschedule(request):
    return render(request, 'reschedule.html')
