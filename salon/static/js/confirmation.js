
document.addEventListener("DOMContentLoaded", function () {

    const loadingBooking = document.getElementById("loadingBooking");
    const bookingError = document.getElementById("bookingError");
    const bookingErrorMessage = document.getElementById("bookingErrorMessage");
    const bookingContent = document.getElementById("bookingContent");
    const retryBtn = document.getElementById("retryBtn");
    const downloadReceiptBtn = document.getElementById("downloadReceiptBtn");
    const viewBookingBtn = document.getElementById("viewBookingBtn");
    const rescheduleBtn = document.getElementById("rescheduleBtn");
    const cancelBtn = document.getElementById("cancelBtn");
    const paymentNotice = document.getElementById("paymentNotice");
    const demoPaymentDisclaimer = document.getElementById("demoPaymentDisclaimer");
    const appointmentInstructions = document.getElementById("appointmentInstructions");
    const managementNotice = document.getElementById("managementNotice");
    const message = document.getElementById("message");

    const urlParams = new URLSearchParams(window.location.search);

    let requestedBookingId = urlParams.get("booking_id");

    let currentBooking = null;

    let isLoading = false;

    function setText(id, value) {

        document.getElementById(id).textContent = value ?? "-";

    }

    function formatAmount(value) {

        return new Intl.NumberFormat("en-IN", {

            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2

        }).format(Number(value));

    }

    function formatDate(value) {

        if (!value) {

            return "-";

        }

        const [year, month, day] =
            value.split("-").map(Number);

        return new Date(year, month - 1, day)
            .toLocaleDateString("en-IN", {

                day: "numeric",
                month: "long",
                year: "numeric"

            });

    }

    function formatDateTime(value) {

        if (!value) {

            return "-";

        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {

            return "-";

        }

        return date.toLocaleString("en-IN", {

            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata"

        });

    }

    function statusClass(value) {

        return String(value || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "-");

    }

    function canRescheduleBooking(booking) {

        if (!booking || !booking.date || !booking.timeValue) {

            return false;

        }

        const status = statusClass(booking.status);

        const allowedStatuses = [

            "confirmed",
            "pending",
            "rescheduled"

        ];

        if (!allowedStatuses.includes(status)) {

            return false;

        }

        const appointmentDateTime = new Date(

            booking.date +
            "T" +
            booking.timeValue +
            ":00+05:30"

        );

        if (Number.isNaN(appointmentDateTime.getTime())) {

            return false;

        }

        return appointmentDateTime.getTime() > Date.now();

    }

    function canCancelBooking(booking) {

        if (!booking || !booking.payment) {

            return false;

        }

        const paymentStatus =
            statusClass(booking.payment.status);

        if (paymentStatus === "paid") {

            return false;

        }

        return canRescheduleBooking(booking);

    }

    function disableActions() {

        downloadReceiptBtn.disabled = true;

        viewBookingBtn.disabled = true;

        rescheduleBtn.disabled = true;

        cancelBtn.disabled = true;

    }

    function showLoading() {

        currentBooking = null;

        loadingBooking.hidden = false;

        bookingError.hidden = true;

        bookingContent.hidden = true;

        retryBtn.disabled = true;

        disableActions();

    }

    function showError(text) {

        currentBooking = null;

        loadingBooking.hidden = true;

        bookingContent.hidden = true;

        bookingError.hidden = false;

        bookingErrorMessage.textContent = text;

        retryBtn.disabled = false;

        disableActions();

    }

    function displayBookingStatus(booking) {

        const status = statusClass(booking.status);

        const bookingStatus =
            document.getElementById("bookingStatus");

        const statusIcon =
            document.getElementById("bookingStatusIcon");

        const confirmationTitle =
            document.getElementById("confirmationTitle");

        const confirmationMessage =
            document.getElementById("confirmationMessage");

        bookingStatus.className = status;

        bookingStatus.textContent = booking.status;

        statusIcon.className =
            "success-icon " + status;

        confirmationTitle.className = status;

        appointmentInstructions.hidden = false;

        downloadReceiptBtn.textContent =
            "Download Booking Receipt";

        switch (status) {

            case "confirmed":

                statusIcon.textContent = "✓";

                confirmationTitle.textContent =
                    "Booking Successful!";

                confirmationMessage.textContent =
                    "Your appointment has been successfully booked.";

                break;

            case "rescheduled":

                statusIcon.textContent = "↻";

                confirmationTitle.textContent =
                    "Appointment Rescheduled!";

                confirmationMessage.textContent =
                    "Your appointment has been successfully rescheduled.";

                break;

            case "cancelled":

                statusIcon.textContent = "✕";

                confirmationTitle.textContent =
                    "Appointment Cancelled";

                confirmationMessage.textContent =
                    "This appointment has been cancelled.";

                appointmentInstructions.hidden = true;

                downloadReceiptBtn.textContent =
                    "Download Cancellation Record";

                break;

            case "pending":

                statusIcon.textContent = "…";

                confirmationTitle.textContent =
                    "Booking Pending";

                confirmationMessage.textContent =
                    "Your appointment is awaiting confirmation.";

                break;

            case "completed":

                statusIcon.textContent = "✓";

                confirmationTitle.textContent =
                    "Appointment Completed";

                confirmationMessage.textContent =
                    "Thank you for visiting SalonEase.";

                appointmentInstructions.hidden = true;

                break;

            default:

                statusIcon.textContent = "i";

                confirmationTitle.textContent =
                    "Appointment Information";

                confirmationMessage.textContent =
                    "View your current appointment details.";

                appointmentInstructions.hidden = true;

        }

    }

    function displayPaymentInformation(payment) {

        setText(

            "serviceAmount",
            formatAmount(payment.serviceAmount)

        );

        setText(

            "bookingFee",
            formatAmount(payment.bookingFee)

        );

        setText(

            "paymentMethod",
            payment.method

        );

        setText(

            "totalPrice",
            formatAmount(payment.totalAmount)

        );

        const paymentStatus =
            document.getElementById("paymentStatus");

        const status = statusClass(payment.status);

        paymentStatus.textContent = payment.status;

        paymentStatus.className = status;

        paymentNotice.className = "payment-notice";

        paymentNotice.hidden = false;

        demoPaymentDisclaimer.hidden = true;

        switch (status) {

            case "pending":

                paymentNotice.classList.add("offline");

                paymentNotice.textContent =
                    payment.method === "Pay at Salon"
                    ? "Payment is pending. Please pay directly when you visit the salon."
                    : "Your payment is awaiting confirmation.";

                break;

            case "demo-paid":

                paymentNotice.classList.add("online");

                paymentNotice.textContent =
                    "Your simulated online payment was recorded successfully. No real money was deducted.";

                demoPaymentDisclaimer.hidden = false;

                break;

            case "paid":

                paymentNotice.classList.add("paid");

                paymentNotice.textContent =
                    "Your payment has been recorded as paid.";

                break;

            case "cancelled":

                paymentNotice.textContent =
                    "The payment record has been cancelled.";

                break;

            case "refunded":

                paymentNotice.textContent =
                    "The payment is recorded as refunded.";

                break;

            case "failed":

                paymentNotice.textContent =
                    "The payment was unsuccessful.";

                break;

            default:

                paymentNotice.hidden = true;

        }

    }

    function updateManagementButtons() {

        if (!currentBooking) {

            disableActions();

            return;

        }

        const status = statusClass(currentBooking.status);

        const paymentStatus =
            statusClass(currentBooking.payment.status);

        const rescheduleEligible =
            canRescheduleBooking(currentBooking);

        const cancelEligible =
            canCancelBooking(currentBooking);

        downloadReceiptBtn.disabled = isLoading;

        viewBookingBtn.disabled = isLoading;

        rescheduleBtn.disabled =
            isLoading || !rescheduleEligible;

        cancelBtn.disabled =
            isLoading || !cancelEligible;

        managementNotice.hidden = false;

        if (status === "cancelled") {

            managementNotice.textContent =
                "This appointment has already been cancelled. Visit My Booking to view your cancellation information.";

        } else if (status === "completed") {

            managementNotice.textContent =
                "This appointment has been completed and cannot be cancelled or rescheduled.";

        } else if (rescheduleEligible && cancelEligible) {

            managementNotice.textContent =
                "You can reschedule or cancel your appointment before its scheduled starting time.";

        } else if (
            rescheduleEligible &&
            paymentStatus === "paid"
        ) {

            managementNotice.textContent =
                "You can reschedule your appointment. Please contact the salon for cancellation and refund assistance.";

        } else if (paymentStatus === "paid") {

            managementNotice.textContent =
                "Online rescheduling is unavailable. Please contact the salon for further assistance.";

        } else {

            managementNotice.textContent =
                "This appointment is not eligible for online cancellation or rescheduling. Visit My Booking to view your appointment status.";

        }

    }

    function displayBooking(booking) {

        currentBooking = booking;

        setText(

            "bookingId",
            booking.bookingId

        );

        setText(

            "bookingCreated",
            formatDateTime(booking.createdAt)

        );

        setText(

            "customerName",
            booking.customer.fullName

        );

        setText(

            "customerEmail",
            booking.customer.email

        );

        setText(

            "customerPhone",

            (booking.customer.countryCode || "+91") +
            " " +
            booking.customer.phone

        );

        setText(

            "customerSuggestions",
            booking.customer.suggestions || "None"

        );

        setText(

            "selectedServices",

            booking.services.map(

                service => service.name

            ).join(", ")

        );

        setText(

            "selectedStylist",
            booking.stylist

        );

        setText(

            "selectedDate",
            formatDate(booking.date)

        );

        setText(

            "selectedTime",
            booking.time

        );

        setText(

            "selectedEndTime",
            booking.endTime

        );

        setText(

            "totalDuration",
            booking.duration + " minutes"

        );

        displayBookingStatus(booking);

        displayPaymentInformation(booking.payment);

        try {

            sessionStorage.setItem(

                "confirmedBooking",
                JSON.stringify(booking)

            );

            sessionStorage.setItem(

                "confirmedBookingId",
                booking.bookingId

            );

        } catch (error) {

            console.warn(
                "Unable to save temporary booking information:",
                error
            );

        }

        loadingBooking.hidden = true;

        bookingError.hidden = true;

        bookingContent.hidden = false;

        updateManagementButtons();

        message.textContent = "";

        message.className = "";

    }

    async function loadBooking() {

        if (isLoading) {

            return;

        }

        isLoading = true;

        showLoading();

        try {

            const apiUrl = requestedBookingId

                ? "/api/bookings/" +
                  encodeURIComponent(requestedBookingId) +
                  "/"

                : "/api/bookings/latest/";

            const response = await fetch(apiUrl, {

                method: "GET",

                cache: "no-store",

                credentials: "same-origin",

                headers: {

                    "Accept": "application/json"

                }

            });

            if (response.status === 404) {

                throw new Error(

                    "Booking not found or you do not have permission to access this appointment."

                );

            }

            const data = await response.json()
                .catch(() => null);

            if (!response.ok || !data || !data.success) {

                throw new Error(

                    data?.message ||

                    data?.error ||

                    "Unable to retrieve your booking."

                );

            }

            const booking = data.booking;

            if (

                !booking ||

                !booking.bookingId ||

                !booking.customer ||

                !booking.payment ||

                !Array.isArray(booking.services) ||

                booking.services.length === 0

            ) {

                throw new Error(

                    "The server returned incomplete booking information."

                );

            }

            if (

                requestedBookingId &&

                booking.bookingId !== requestedBookingId

            ) {

                throw new Error(

                    "The returned booking reference does not match your request."

                );

            }

            displayBooking(booking);

            requestedBookingId = booking.bookingId;

            window.history.replaceState(

                null,

                "",

                "/confirmation/?booking_id=" +
                encodeURIComponent(booking.bookingId)

            );

        } catch (error) {

            console.error(

                "Booking retrieval error:",

                error

            );

            showError(

                error.message ||

                "Unable to connect to the server. Please try again."

            );

        } finally {

            isLoading = false;

            retryBtn.disabled = false;

            updateManagementButtons();

        }

    }

    function openReschedulePage() {

        if (

            !currentBooking ||

            isLoading ||

            !canRescheduleBooking(currentBooking)

        ) {

            updateManagementButtons();

            return;

        }

        window.location.href =

            "/reschedule/?booking_id=" +

            encodeURIComponent(currentBooking.bookingId);

    }

    retryBtn.addEventListener(

        "click",

        function () {

            loadBooking();

        }

    );

    viewBookingBtn.addEventListener(

        "click",

        function () {

            if (!currentBooking || isLoading) {

                return;

            }

            window.location.href =

                "/my-booking/?booking_id=" +

                encodeURIComponent(currentBooking.bookingId);

        }

    );

    rescheduleBtn.addEventListener(

        "click",

        function () {

            openReschedulePage();

        }

    );

    cancelBtn.addEventListener(

        "click",

        function () {

            if (

                !currentBooking ||

                isLoading ||

                !canCancelBooking(currentBooking)

            ) {

                updateManagementButtons();

                return;

            }

            window.location.href =

                "/my-booking/?booking_id=" +

                encodeURIComponent(currentBooking.bookingId) +

                "&action=cancel";

        }

    );

    downloadReceiptBtn.addEventListener(

        "click",

        function () {

            if (!currentBooking || isLoading) {

                return;

            }

            const originalTitle = document.title;

            const status =
                statusClass(currentBooking.status);

            document.title =

                status === "cancelled"

                ? "SalonEase_Cancellation_" +
                  currentBooking.bookingId

                : "SalonEase_Receipt_" +
                  currentBooking.bookingId;

            try {

                window.print();

            } finally {

                document.title = originalTitle;

            }

        }

    );

    window.addEventListener(

        "pageshow",

        function (event) {

            if (event.persisted) {

                window.location.reload();

            }

        }

    );

    loadBooking();

});
