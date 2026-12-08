
# SalonEase - Salon Slot Booking System

## Project Overview

SalonEase is a full-stack web application designed to simplify salon appointment booking and management using Python and Django.

## Technologies Used

- Python
- Django
- HTML5
- CSS3
- JavaScript
- SQLite
- Django ORM
- Git and GitHub

## Customer Features

- Salon service selection
- Stylist selection
- Date and time slot selection
- Customer details
- Payment interface
- Booking confirmation
- View bookings
- Appointment rescheduling

## Admin Features

- Customer management
- Service management
- Stylist management
- Appointment management
- Payment record management
- Rescheduling history

## Installation and Setup

### Clone the repository

```bash
git clone https://github.com/hemanthbusam/SalonEase.git
cd SalonEase
```

### Create a virtual environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### Install dependencies

```bash
pip install -r requirements.txt
```

### Configure environment variables

Create a .env file using .env.example as a reference.

Generate your own Django secret key and configure
the required environment variables.

### Apply migrations

```bash
python manage.py migrate
```

### Create admin account

```bash
python manage.py createsuperuser
```

### Run the project

```bash
python manage.py runserver
```

## Application URLs

- Customer Website: http://127.0.0.1:8000/
- Admin Panel: http://127.0.0.1:8000/admin/

## Future Enhancements

- Multi-salon booking platform
- Salon owner dashboard
- Multiple branch management
- Online payment gateway integration
- Email and SMS notifications
- Cloud deployment

## Project Status

Under active development.

## Developer

Hemanth Busam

- GitHub: https://github.com/hemanthbusam
- LinkedIn: https://www.linkedin.com/in/hemanth-busam
