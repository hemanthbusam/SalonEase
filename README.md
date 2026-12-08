
# SalonEase - Salon Slot Booking System

## Project Overview

SalonEase is a full-stack web application designed to simplify salon appointment booking and management using Python and Django.

The application allows customers to select salon services, choose stylists, book available appointment slots, select payment methods, and manage their bookings.

It also provides an administration dashboard for managing customers, services, stylists, appointments, and payment records.

## Technologies Used

### Frontend

- HTML5
- CSS3
- JavaScript

### Backend

- Python
- Django
- Django ORM

### Database

- SQLite

### Development Tools

- Visual Studio Code
- Git
- GitHub

## Customer Features

- User-friendly homepage
- Salon service selection
- Stylist selection
- Date and time slot selection
- Customer details collection
- Payment interface
- Booking confirmation
- View bookings
- Appointment rescheduling
- Booking summary

## Admin Features

- Secure admin authentication
- Customer management
- Service management
- Stylist management
- Appointment management
- Payment record management
- Rescheduling history
- Service image management

## System Architecture

The application follows Django's Model-View-Template (MVT) architecture.

- Model: Manages application data and database operations.
- View: Handles application requests and business logic.
- Template: Displays the user interface using HTML, CSS, and JavaScript.
- Database: Stores customer, service, stylist, appointment, and payment information.

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/hemanthbusam/SalonEase.git
cd SalonEase
```

### 2. Create a virtual environment

```powershell
python -m venv venv
```

### 3. Activate the virtual environment

For Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

For Windows Command Prompt:

```cmd
venv\Scripts\activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Generate a Django secret key

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

### 6. Configure environment variables

Create a `.env` file in the project root directory using `.env.example` as a reference.

Add the following environment variables:

```env
DJANGO_SECRET_KEY=your_generated_secret_key
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
```

Replace `your_generated_secret_key` with the secret key generated in the previous step.

Never upload the `.env` file or expose secret keys on GitHub.

### 7. Apply database migrations

```bash
python manage.py migrate
```

### 8. Create an admin account

```bash
python manage.py createsuperuser
```

Enter your username, email address, and password.

### 9. Run the project

```bash
python manage.py runserver
```

Alternatively, run the project on port 8001:

```bash
python manage.py runserver 8001
```

If local DEBUG settings are being overridden by an existing PowerShell environment variable, run:

```powershell
$env:DJANGO_DEBUG = "True"
python manage.py runserver 8001
```

## Application URLs

### Default Port 8000

- Customer Website: http://127.0.0.1:8000/
- Admin Panel: http://127.0.0.1:8000/admin/

### Alternative Port 8001

- Customer Website: http://localhost:8001/
- Admin Panel: http://localhost:8001/admin/

Use HTTP for local development. HTTPS should be configured for production deployment.

## Booking Workflow

1. Visit the SalonEase homepage.
2. Select the required salon services.
3. Choose a preferred stylist.
4. Select an available date and time slot.
5. Enter customer details.
6. Select a payment method.
7. Confirm the appointment.
8. View the booking confirmation.

## Project Screenshots

### 1. Homepage

The landing page introduces SalonEase and provides access to salon appointment booking.

![Homepage](screenshots/homepage.png)

### 2. Service Selection

Customers can browse and select their preferred salon services.

![Service Selection](screenshots/services.png)

### 3. Stylist Selection

Customers can select their preferred stylist.

![Stylist Selection](screenshots/stylists.png)

### 4. Date and Time Selection

Customers can select an available appointment date and time slot.

![Date and Time Selection](screenshots/slots.png)

### 5. Customer Details

Customers can enter their contact information for appointment booking.

![Customer Details](screenshots/customer.png)

### 6. Payment Page

Customers can select their preferred payment method through the payment interface.

![Payment Page](screenshots/payment.png)

### 7. Booking Confirmation

Displays the booking ID, selected services, stylist, appointment date, time, and booking summary.

![Booking Confirmation](screenshots/confirmation.png)

### 8. Admin Dashboard

Administrators can manage customers, services, stylists, appointments, and payment records.

![Admin Dashboard](screenshots/admin.png)

## Security Features

- Environment-based configuration
- Django CSRF protection
- Django admin authentication
- Password validation
- Django ORM for database operations
- Secure cookie settings for production
- HTTPS redirect configuration for production
- Secret key protection using environment variables

## Future Enhancements

- Multi-salon booking platform
- Salon owner registration
- Dedicated salon owner dashboard
- Multiple branch management
- Customer registration and login
- Online payment gateway integration
- Email and SMS notifications
- Customer ratings and reviews
- Offers and discount management
- Advanced analytics dashboard
- PostgreSQL database integration
- Cloud deployment

## Project Status

Under active development.

The current version focuses on single-salon appointment booking and administration.

Future versions will expand SalonEase into a multi-salon booking platform with dedicated customer, salon owner, and platform administrator interfaces.

The payment interface is currently part of the booking workflow. Live payment gateway integration is planned as a future enhancement.

## Developer

**Hemanth Busam**

- GitHub: [hemanthbusam](https://github.com/hemanthbusam)
- LinkedIn: [Hemanth Busam](https://www.linkedin.com/in/hemanth-busam)

## Acknowledgements

This project was developed to demonstrate practical full-stack web development skills using Python, Django, JavaScript, and database management.

---

**SalonEase - Simplifying Salon Appointment Booking**
