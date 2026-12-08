
document.addEventListener("DOMContentLoaded", function () {

    const loadingBooking = document.getElementById("loadingBooking");
    const bookingError = document.getElementById("bookingError");
    const bookingErrorMessage = document.getElementById("bookingErrorMessage");
    const emptyBooking = document.getElementById("emptyBooking");
    const bookingContent = document.getElementById("bookingContent");
    const retryBtn = document.getElementById("retryBtn");
    const downloadReceiptBtn = document.getElementById("downloadReceiptBtn");
    const rescheduleBtn = document.getElementById("rescheduleBtn");
    const cancelBtn = document.getElementById("cancelBtn");
    const cancellationInfo = document.getElementById("cancellationInfo");
    const rescheduleInfo = document.getElementById("rescheduleInfo");
    const paymentNotice = document.getElementById("paymentNotice");
    const demoPaymentDisclaimer = document.getElementById("demoPaymentDisclaimer");
    const appointmentInstructions = document.getElementById("appointmentInstructions");
    const managementNotice = document.getElementById("managementNotice");
    const actionLoading = document.getElementById("actionLoading");
    const cancelModal = document.getElementById("cancelModal");
    const keepBookingBtn = document.getElementById("keepBookingBtn");
    const confirmCancelBtn = document.getElementById("confirmCancelBtn");
    const message = document.getElementById("message");

    const urlParams = new URLSearchParams(window.location.search);

    let requestedBookingId = urlParams.get("booking_id");
    let requestedAction = urlParams.get("action");

    let currentBooking = null;
    let isLoading = false;
    let isCancelling = false;
    let cancellationBlocked = false;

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

        const [year, month, day] = value.split("-").map(Number);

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

        const paymentStatus = statusClass(
            booking.payment.status
        );

        if (paymentStatus === "paid") {
            return false;
        }

        return canRescheduleBooking(booking);

    }

    function updateCancellationButton() {

        const cancelEligible = canCancelBooking(currentBooking);

        const rescheduleEligible = canRescheduleBooking(
            currentBooking
        );

        const actionsBlocked =
            isLoading ||
            isCancelling ||
            cancellationBlocked;

        cancelBtn.disabled =
            !cancelEligible ||
            actionsBlocked;

        confirmCancelBtn.disabled = cancelBtn.disabled;

        rescheduleBtn.disabled =
            !rescheduleEligible ||
            actionsBlocked;

        downloadReceiptBtn.disabled =
            !currentBooking ||
            isLoading ||
            isCancelling;

        if (!currentBooking) {
            return;
        }

        managementNotice.hidden = false;

        const status = statusClass(currentBooking.status);

        const paymentStatus = statusClass(
            currentBooking.payment.status
        );

        if (status === "cancelled") {

            managementNotice.textContent =
                "This appointment has already been cancelled.";

        } else if (status === "completed") {

            managementNotice.textContent =
                "Completed appointments cannot be cancelled or rescheduled.";

        } else if (isCancelling) {

            managementNotice.textContent =
                "Please wait while your appointment is being updated.";

        } else if (cancellationBlocked) {

            managementNotice.textContent =
                "Please refresh the page to verify your appointment status.";

        } else if (cancelEligible && rescheduleEligible) {

            managementNotice.textContent =
                "You can reschedule or cancel your appointment before its scheduled starting time.";

        } else if (rescheduleEligible && paymentStatus === "paid") {

            managementNotice.textContent =
                "You can reschedule your appointment. Please contact the salon for cancellation and refund assistance.";

        } else if (paymentStatus === "paid") {

            managementNotice.textContent =
                "Online rescheduling is unavailable. Please contact the salon for further assistance.";

        } else {

            managementNotice.textContent =
                "This appointment is not eligible for online cancellation or rescheduling.";

        }

    }

    function disableActions() {

        downloadReceiptBtn.disabled = true;
        rescheduleBtn.disabled = true;
        cancelBtn.disabled = true;
        confirmCancelBtn.disabled = true;

    }

    function showLoading() {

        currentBooking = null;

        loadingBooking.hidden = false;
        bookingError.hidden = true;
        emptyBooking.hidden = true;
        bookingContent.hidden = true;
        actionLoading.hidden = true;

        retryBtn.disabled = true;

        disableActions();

    }

    function showEmptyBooking() {

        currentBooking = null;

        loadingBooking.hidden = true;
        bookingError.hidden = true;
        bookingContent.hidden = true;
        emptyBooking.hidden = false;

        disableActions();

    }

    function showError(text) {

        currentBooking = null;

        loadingBooking.hidden = true;
        emptyBooking.hidden = true;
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

        bookingStatus.className = status;
        bookingStatus.textContent = booking.status;

        cancellationInfo.hidden = true;
        rescheduleInfo.hidden = true;
        appointmentInstructions.hidden = false;

        downloadReceiptBtn.textContent =
            "Download Booking Receipt";

        rescheduleBtn.disabled = true;
        cancelBtn.disabled = true;
        confirmCancelBtn.disabled = true;

        managementNotice.hidden = false;

        if (booking.rescheduledAt) {

            rescheduleInfo.hidden = false;

            setText(
                "previousDate",
                formatDate(booking.previousDate)
            );

            setText(
                "previousTime",
                booking.previousTime
            );

            setText(
                "rescheduledDate",
                formatDateTime(booking.rescheduledAt)
            );

            setText(
                "rescheduleCount",
                booking.rescheduleCount || 0
            );

        }

        switch (status) {

            case "confirmed":

                break;

            case "pending":

                managementNotice.textContent =
                    "Your appointment is awaiting confirmation.";

                break;

            case "rescheduled":

                break;

            case "cancelled":

                cancellationInfo.hidden = false;

                appointmentInstructions.hidden = true;

                setText(
                    "cancelledDate",
                    formatDateTime(booking.cancelledAt)
                );

                downloadReceiptBtn.textContent =
                    "Download Cancellation Record";

                managementNotice.textContent =
                    "This appointment has already been cancelled.";

                break;

            case "completed":

                appointmentInstructions.hidden = true;

                managementNotice.textContent =
                    "This appointment has been completed.";

                break;

            default:

                appointmentInstructions.hidden = true;

                managementNotice.textContent =
                    "Appointment management is currently unavailable.";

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

        paymentStatus.className = status;
        paymentStatus.textContent = payment.status;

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
                    "Your payment is recorded as refunded.";

                break;

            case "failed":

                paymentNotice.textContent =
                    "Your payment was unsuccessful.";

                break;

            default:

                paymentNotice.hidden = true;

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
            "bookingUpdated",
            formatDateTime(booking.updatedAt)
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
        emptyBooking.hidden = true;
        bookingContent.hidden = false;

        message.textContent = "";
        message.className = "";

        updateCancellationButton();

    }

    function getCSRFToken() {

        const csrfInput = document.querySelector(
            'input[name="csrfmiddlewaretoken"]'
        );

        return csrfInput ? csrfInput.value : "";

    }

    function openCancellationModal() {

        if (
            isLoading ||
            isCancelling ||
            cancellationBlocked ||
            !canCancelBooking(currentBooking)
        ) {

            updateCancellationButton();

            return;

        }

        confirmCancelBtn.disabled = false;

        if (!cancelModal.open) {

            cancelModal.showModal();

        }

    }

    function closeCancellationModal() {

        if (cancelModal.open) {

            cancelModal.close();

        }

    }

    function openReschedulePage() {

        if (
            isLoading ||
            isCancelling ||
            cancellationBlocked ||
            cancelModal.open ||
            !canRescheduleBooking(currentBooking)
        ) {

            updateCancellationButton();

            return;

        }

        window.location.href =
            "/reschedule/?booking_id=" +
            encodeURIComponent(currentBooking.bookingId);

    }

    async function cancelAppointment() {

        if (
            isLoading ||
            isCancelling ||
            cancellationBlocked ||
            !canCancelBooking(currentBooking)
        ) {

            closeCancellationModal();

            updateCancellationButton();

            return;

        }

        const bookingId = currentBooking.bookingId;

        const csrfToken = getCSRFToken();

        if (!csrfToken) {

            closeCancellationModal();

            message.className = "error";

            message.textContent =
                "Security token missing. Please refresh the page.";

            return;

        }

        isCancelling = true;

        closeCancellationModal();

        actionLoading.hidden = false;

        message.textContent = "";
        message.className = "";

        updateCancellationButton();

        try {

            const response = await fetch(

                "/api/bookings/" +
                encodeURIComponent(bookingId) +
                "/cancel/",

                {

                    method: "POST",

                    credentials: "same-origin",

                    headers: {

                        "Content-Type": "application/json",

                        "Accept": "application/json",

                        "X-CSRFToken": csrfToken

                    },

                    body: JSON.stringify({})

                }

            );

            const data = await response.json()
                .catch(() => null);

            if (
                !response.ok ||
                !data ||
                !data.success
            ) {

                throw new Error(

                    data?.message ||

                    data?.error ||

                    "Unable to verify cancellation."

                );

            }

            const booking = data.booking;

            if (
                !booking ||
                booking.bookingId !== bookingId ||
                statusClass(booking.status) !== "cancelled" ||
                !booking.customer ||
                !booking.payment ||
                !Array.isArray(booking.services) ||
                booking.services.length === 0
            ) {

                throw new Error(
                    "Unable to verify the cancellation result."
                );

            }

            displayBooking(booking);

            message.className = "success";

            message.textContent =
                "Your appointment has been cancelled successfully. Your reserved time slot has been released.";

            cancellationInfo.scrollIntoView({

                behavior: "smooth",

                block: "center"

            });

        } catch (error) {

            console.error(
                "Appointment cancellation error:",
                error
            );

            cancellationBlocked = true;

            await loadBooking();

            if (
                currentBooking &&
                statusClass(currentBooking.status) === "cancelled"
            ) {

                message.className = "success";

                message.textContent =
                    "Your appointment is confirmed as cancelled.";

            } else if (currentBooking) {

                message.className = "error";

                message.textContent =
                    error.message +
                    " Please refresh the page before trying again.";

            }

        } finally {

            isCancelling = false;

            actionLoading.hidden = true;

            updateCancellationButton();

        }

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

                showEmptyBooking();

                return;

            }

            const data = await response.json()
                .catch(() => null);

            if (
                !response.ok ||
                !data ||
                !data.success
            ) {

                throw new Error(

                    data?.message ||

                    data?.error ||

                    "Unable to retrieve your appointment."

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

                "/my-booking/?booking_id=" +
                encodeURIComponent(booking.bookingId)

            );

        } catch (error) {

            console.error(
                "My Booking retrieval error:",
                error
            );

            showError(

                error.message ||

                "Unable to connect to the server. Please try again."

            );

        } finally {

            isLoading = false;

            retryBtn.disabled = false;

            updateCancellationButton();

            if (
                requestedAction === "cancel" &&
                currentBooking
            ) {

                requestedAction = null;

                if (
                    canCancelBooking(currentBooking) &&
                    !isCancelling &&
                    !cancellationBlocked
                ) {

                    openCancellationModal();

                } else {

                    message.className = "error";

                    message.textContent =
                        "This appointment is not eligible for online cancellation.";

                }

            } else if (
                requestedAction === "rescheduled" &&
                currentBooking
            ) {

                requestedAction = null;

                if (
                    statusClass(currentBooking.status) === "rescheduled" &&
                    currentBooking.rescheduledAt
                ) {

                    message.className = "success";

                    message.textContent =
                        "Your appointment has been rescheduled successfully. Your new appointment details are displayed above.";

                    rescheduleInfo.scrollIntoView({

                        behavior: "smooth",

                        block: "center"

                    });

                } else {

                    message.className = "error";

                    message.textContent =
                        "Please review your current appointment details. The rescheduled status could not be verified.";

                }

            }

        }

    }

    retryBtn.addEventListener(

        "click",

        function () {

            if (!isCancelling) {

                loadBooking();

            }

        }

    );

    downloadReceiptBtn.addEventListener(

        "click",

        function () {

            if (
                !currentBooking ||
                isLoading ||
                isCancelling
            ) {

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

    rescheduleBtn.addEventListener(

        "click",

        function () {

            openReschedulePage();

        }

    );

    keepBookingBtn.addEventListener(

        "click",

        function () {

            closeCancellationModal();

        }

    );

    cancelBtn.addEventListener(

        "click",

        function () {

            openCancellationModal();

        }

    );

    confirmCancelBtn.addEventListener(

        "click",

        function () {

            cancelAppointment();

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
