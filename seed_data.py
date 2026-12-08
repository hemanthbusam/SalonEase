
import os
import django
from decimal import Decimal

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings"
)

django.setup()

from django.db import transaction
from salon.models import Service, Stylist


services_data = [
    ("Haircut", "Professional haircut", 200, 30, "images/hair.jpg"),
    ("Hair Styling", "Professional hair styling", 350, 45, "images/hair.jpg"),
    ("Beard Trimming", "Beard trimming and shaping", 150, 15, "images/beard.jpg"),
    ("Facial", "Refreshing skin care treatment", 500, 45, "images/facial.jpg"),
    ("Hair Coloring", "Professional hair coloring", 800, 60, "images/hair.jpg"),
    ("Makeup", "Professional makeup services", 1000, 60, "images/makeup.jpg"),
    ("Manicure", "Professional hand and nail care", 400, 30, "images/nails.jpg"),
    ("Pedicure", "Professional foot and nail care", 450, 30, "images/nails.jpg")
]


stylists_data = [
    {
        "name": "Rahul",
        "specialization": "Senior Hair Stylist",
        "experience": 5,
        "rating": "4.8",
        "image": "images/rahul.jpg",
        "services": [
            "Haircut",
            "Hair Styling",
            "Hair Coloring",
            "Beard Trimming"
        ]
    },
    {
        "name": "Priya",
        "specialization": "Beauty & Makeup Specialist",
        "experience": 6,
        "rating": "4.9",
        "image": "images/priya.jpg",
        "services": [
            "Makeup",
            "Facial",
            "Hair Styling",
            "Hair Coloring"
        ]
    },
    {
        "name": "Arjun",
        "specialization": "Haircut & Beard Specialist",
        "experience": 4,
        "rating": "4.7",
        "image": "images/arjun.jpg",
        "services": [
            "Haircut",
            "Beard Trimming",
            "Hair Styling"
        ]
    },
    {
        "name": "Sneha",
        "specialization": "Skin & Nail Specialist",
        "experience": 5,
        "rating": "4.8",
        "image": "images/sneha.jpg",
        "services": [
            "Facial",
            "Manicure",
            "Pedicure",
            "Makeup"
        ]
    }
]


@transaction.atomic
def seed_database():

    print("\nInserting SalonEase Services...\n")

    for name, description, price, duration, image in services_data:

        service, created = Service.objects.get_or_create(
            name=name,
            defaults={
                "description": description,
                "price": Decimal(str(price)),
                "duration": duration,
                "image": image,
                "is_active": True
            }
        )

        if created:
            print(f"Created Service: {service.name}")
        else:
            print(f"Service Already Exists: {service.name}")

    print("\nInserting SalonEase Stylists...\n")

    for data in stylists_data:

        stylist, created = Stylist.objects.get_or_create(
            name=data["name"],
            defaults={
                "specialization": data["specialization"],
                "experience": data["experience"],
                "rating": Decimal(data["rating"]),
                "image": data["image"],
                "is_available": True
            }
        )

        if created:

            assigned_services = Service.objects.filter(
                name__in=data["services"]
            )

            stylist.services.set(assigned_services)

            print(f"Created Stylist: {stylist.name}")

        else:

            print(f"Stylist Already Exists: {stylist.name}")


if __name__ == "__main__":

    seed_database()

    print("\n====================================")
    print("SalonEase Database Setup Successful!")
    print("====================================")
    print(f"Total Services: {Service.objects.count()}")
    print(f"Total Stylists: {Stylist.objects.count()}")
    print("====================================\n")
