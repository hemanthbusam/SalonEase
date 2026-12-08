
document.addEventListener("DOMContentLoaded", function () {

    const paymentForm = document.getElementById("paymentForm");

    const continueBtn = document.getElementById("continueBtn");

    const paymentNotice = document.getElementById("paymentNotice");

    const bookingLoading = document.getElementById("bookingLoading");

    const bookingError = document.getElementById("bookingError");

    const bookingErrorMessage =
        document.getElementById("bookingErrorMessage");

    const changeSlotBtn = document.getElementById("changeSlotBtn");

    const changeServicesBtn =
        document.getElementById("changeServicesBtn");

    const checkBookingBtn =
        document.getElementById("checkBookingBtn");

    const message = document.getElementById("message");

    const paymentRadios = document.querySelectorAll(
        'input[name="paymentMethod"]'
    );

    const paymentCards =
        document.querySelectorAll(".payment-card");

    let selectedServices = [];
    let customerDetails = null;

    try {

        selectedServices = JSON.parse(
            sessionStorage.getItem("selectedServices") || "[]"
        );

        customerDetails = JSON.parse(
            sessionStorage.getItem("customerDetails") || "null"
        );

    } catch (error) {

        window.location.replace("/services/");
        return;

    }

    if (
        !Array.isArray(selectedServices) ||
        selectedServices.length === 0 ||
        selectedServices.some(service =>
            !service ||
            !Number.isInteger(Number(service.id)) ||
            Number(service.id) <= 0
        )
    ) {

        window.location.replace("/services/");
        return;

    }

    const selectedStylist =
        sessionStorage.getItem("selectedStylist");

    const selectedStylistId =
        sessionStorage.getItem("selectedStylistId");

    const selectedDate =
        sessionStorage.getItem("selectedDate");

    const selectedTime =
        sessionStorage.getItem("selectedTime");

    const selectedTimeValue =
        sessionStorage.getItem("selectedTimeValue");

    const selectedEndTime =
        sessionStorage.getItem("selectedEndTime");

    if (
        !selectedStylist ||
        !selectedStylistId ||
        (
            selectedStylistId !== "any" &&
            (
                !Number.isInteger(Number(selectedStylistId)) ||
                Number(selectedStylistId) <= 0
            )
        )
    ) {

        window.location.replace("/stylists/");
        return;

    }

    if (
        !selectedDate ||
        !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ||
        !selectedTime ||
        !selectedTimeValue ||
        !/^\d{2}:\d{2}$/.test(selectedTimeValue)
    ) {

        window.location.replace("/slots/");
        return;

    }

    if (
        !customerDetails ||
        typeof customerDetails.fullName !== "string" ||
        customerDetails.fullName.trim().length < 2 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            customerDetails.email || ""
        ) ||
        !/^[6-9][0-9]{9}$/.test(
            customerDetails.phone || ""
        )
    ) {

        window.location.replace("/customer/");
        return;

    }

    const serviceIds = selectedServices.map(
        service => Number(service.id)
    );

    const serviceAmount = selectedServices.reduce(
        (total, service) => total + Number(service.price),
        0
    );

    const duration = selectedServices.reduce(
        (total, service) => total + Number(service.duration),
        0
    );

    if (
        !Number.isFinite(serviceAmount) ||
        serviceAmount < 0 ||
        !Number.isInteger(duration) ||
        duration <= 0
    ) {

        window.location.replace("/services/");
        return;

    }

    const bookingFee = 0;

    const totalAmount = serviceAmount + bookingFee;

    let paymentMethod = "";

    let isSubmitting = false;

    let bookingCompleted = false;

    let bookingBlocked = false;

    function formatAmount(value) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(value);

    }

    function formatDate(value) {

        const [year, month, day] =
            value.split("-").map(Number);

        return new Date(year, month - 1, day)
            .toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

    }

    function setText(id, value) {

        document.getElementById(id).textContent = value;

    }

    function displayBookingSummary() {

        setText(
            "customerName",
            customerDetails.fullName
        );

        setText(
            "customerEmail",
            customerDetails.email
        );

        setText(
            "customerPhone",
            "+91 " + customerDetails.phone
        );

        setText(
            "customerSuggestions",
            customerDetails.suggestions || "None"
        );

        setText(
            "selectedServices",
            selectedServices.map(
                service => service.name
            ).join(", ")
        );

        setText(
            "selectedStylist",
            selectedStylist
        );

        setText(
            "selectedDate",
            formatDate(selectedDate)
        );

        setText(
            "selectedTime",
            selectedTime
        );

        setText(
            "estimatedEndTime",
            selectedEndTime || "-"
        );

        setText(
            "totalDuration",
            duration + " minutes"
        );

        setText(
            "serviceAmount",
            formatAmount(serviceAmount)
        );

        setText(
            "bookingFee",
            formatAmount(bookingFee)
        );

        setText(
            "totalPrice",
            formatAmount(totalAmount)
        );

    }

    function hideBookingError() {

        bookingError.hidden = true;

        bookingErrorMessage.textContent = "";

        changeSlotBtn.hidden = true;

        changeServicesBtn.hidden = true;

        checkBookingBtn.hidden = true;

    }

    function showBookingError(text, type) {

        bookingError.hidden = false;

        bookingErrorMessage.textContent = text;

        changeSlotBtn.hidden = type !== "slot";

        changeServicesBtn.hidden = type !== "services";

        checkBookingBtn.hidden = type !== "unknown";

        bookingError.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    }

    function updatePaymentSelection() {

        const selectedRadio = document.querySelector(
            'input[name="paymentMethod"]:checked'
        );

        paymentMethod = selectedRadio
            ? selectedRadio.value
            : "";

        paymentCards.forEach(card => {

            const radio = card.querySelector(
                'input[type="radio"]'
            );

            card.classList.toggle(
                "selected",
                radio.checked
            );

        });

        paymentNotice.classList.remove(
            "online",
            "offline"
        );

        setText(
            "selectedPayment",
            paymentMethod || "Not Selected"
        );

        if (!paymentMethod) {

            continueBtn.textContent =
                "Select Payment Method";

            paymentNotice.textContent =
                "Please select a payment method.";

        } else if (paymentMethod === "Pay at Salon") {

            paymentNotice.classList.add("offline");

            paymentNotice.textContent =
                "Your appointment will be confirmed with payment pending. Pay directly when you visit the salon.";

            continueBtn.textContent =
                "Confirm Appointment →";

        } else {

            paymentNotice.classList.add("online");

            paymentNotice.textContent =
                "This is a demo payment. No real money will be deducted.";

            continueBtn.textContent =
                "Demo Pay " +
                formatAmount(totalAmount) +
                " →";

        }

        if (paymentMethod) {

            sessionStorage.setItem(
                "selectedPaymentMethod",
                paymentMethod
            );

        }

        continueBtn.disabled =
            !paymentMethod ||
            isSubmitting ||
            bookingCompleted ||
            bookingBlocked;

    }

    function setProcessing(processing) {

        isSubmitting = processing;

        bookingLoading.hidden = !processing;

        paymentRadios.forEach(radio => {

            radio.disabled =
                processing ||
                bookingCompleted ||
                bookingBlocked;

        });

        updatePaymentSelection();

        if (processing) {

            continueBtn.textContent =
                "Processing Booking...";

        }

    }

    function getCSRFToken() {

        const csrfInput = paymentForm.querySelector(
            'input[name="csrfmiddlewaretoken"]'
        );

        return csrfInput ? csrfInput.value : "";

    }

    function clearSlotSelection() {

        sessionStorage.removeItem("selectedTime");

        sessionStorage.removeItem("selectedTimeValue");

        sessionStorage.removeItem("selectedTimeMinutes");

        sessionStorage.removeItem("selectedEndTime");

        sessionStorage.removeItem("paymentDetails");

    }

    async function verifyServices() {

        const response = await fetch("/api/services/", {
            method: "GET",
            cache: "no-store",
            headers: {
                "Accept": "application/json"
            }
        });

        const data = await response.json();

        if (
            !response.ok ||
            !data.success ||
            !Array.isArray(data.services)
        ) {

            throw new Error(
                "Unable to verify service prices. Please try again."
            );

        }

        for (const selected of selectedServices) {

            const current = data.services.find(
                service => Number(service.id) ===
                    Number(selected.id)
            );

            if (
                !current ||
                Number(current.price) !==
                    Number(selected.price) ||
                Number(current.duration) !==
                    Number(selected.duration)
            ) {

                const error = new Error(
                    "Selected services, prices or durations have changed. Please review your services again."
                );

                error.type = "services";

                throw error;

            }

        }

    }

    async function createBooking() {

        const csrfToken = getCSRFToken();

        if (!csrfToken) {

            throw new Error(
                "Security token missing. Please refresh the page."
            );

        }

        const bookingData = {

            customer: {

                fullName: customerDetails.fullName.trim(),

                email: customerDetails.email.trim(),

                phone: customerDetails.phone.trim(),

                suggestions:
                    customerDetails.suggestions || ""

            },

            service_ids: serviceIds,

            stylist_id:
                selectedStylistId === "any"
                    ? "any"
                    : Number(selectedStylistId),

            date: selectedDate,

            time: selectedTimeValue,

            payment_method: paymentMethod

        };

        let response;
        let data;

        try {

            response = await fetch("/api/bookings/", {

                method: "POST",

                credentials: "same-origin",

                headers: {

                    "Content-Type": "application/json",

                    "Accept": "application/json",

                    "X-CSRFToken": csrfToken

                },

                body: JSON.stringify(bookingData)

            });

            data = await response.json();

        } catch (error) {

            const uncertainError = new Error(
                "The booking result could not be verified. Check your existing booking before trying again."
            );

            uncertainError.type = "unknown";

            throw uncertainError;

        }

        if (response.status >= 500) {

            const error = new Error(
                "The server could not confirm the booking result. Check your existing booking before trying again."
            );

            error.type = "unknown";

            throw error;

        }

        if (!response.ok || !data.success) {

            const error = new Error(
                data.message ||
                data.error ||
                "Unable to create your appointment."
            );

            if (response.status === 409) {

                error.type = "slot";

            } else {

                error.type = "general";

            }

            throw error;

        }

        if (!data.booking || !data.booking.bookingId) {

            const error = new Error(
                "The server returned an incomplete booking response. Please check your existing booking."
            );

            error.type = "unknown";

            throw error;

        }

        return data.booking;

    }

    paymentRadios.forEach(radio => {

        radio.addEventListener("change", function () {

            if (isSubmitting || bookingBlocked) {

                return;

            }

            hideBookingError();

            message.textContent = "";

            updatePaymentSelection();

        });

    });

    paymentForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            if (
                isSubmitting ||
                bookingCompleted ||
                bookingBlocked
            ) {

                return;

            }

            if (
                !["UPI", "Card", "Pay at Salon"]
                    .includes(paymentMethod)
            ) {

                message.className = "error";

                message.textContent =
                    "Please select a valid payment method.";

                return;

            }

            hideBookingError();

            message.textContent = "";

            setProcessing(true);

            try {

                await verifyServices();

                const booking = await createBooking();

                bookingCompleted = true;

                sessionStorage.setItem(
                    "confirmedBooking",
                    JSON.stringify(booking)
                );

                sessionStorage.setItem(
                    "confirmedBookingId",
                    booking.bookingId
                );

                sessionStorage.setItem(
                    "paymentDetails",
                    JSON.stringify(booking.payment)
                );

                sessionStorage.setItem(
                    "selectedStylist",
                    booking.stylist
                );

                sessionStorage.setItem(
                    "selectedStylistId",
                    String(booking.stylistId)
                );

                sessionStorage.setItem(
                    "selectedEndTime",
                    booking.endTime
                );

                sessionStorage.setItem(
                    "bookingSubmissionCompleted",
                    "true"
                );

                message.className = "success";

                message.textContent =
                    "Appointment created successfully!";

                continueBtn.textContent =
                    "Booking Confirmed ✓";

                window.location.replace(
                    "/confirmation/?booking_id=" +
                    encodeURIComponent(booking.bookingId)
                );

            } catch (error) {

                console.error("Booking error:", error);

                if (
                    error.type === "slot" ||
                    error.type === "services" ||
                    error.type === "unknown"
                ) {

                    bookingBlocked = true;

                }

                if (error.type === "slot") {

                    clearSlotSelection();

                }

                showBookingError(
                    error.message ||
                    "Something went wrong. Please try again.",
                    error.type || "general"
                );

            } finally {

                if (!bookingCompleted) {

                    setProcessing(false);

                }

            }

        }
    );

    const savedPaymentMethod =
        sessionStorage.getItem("selectedPaymentMethod");

    paymentRadios.forEach(radio => {

        radio.checked =
            radio.value === savedPaymentMethod;

    });

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            window.location.reload();

        }

    });

    displayBookingSummary();

    updatePaymentSelection();

});
