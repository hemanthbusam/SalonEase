
document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    const filterForm = document.getElementById(
        "appointmentFilterForm"
    );

    const searchInput = document.getElementById("search");

    const fromDate = document.getElementById("fromDate");

    const toDate = document.getElementById("toDate");

    const filterError = document.getElementById("filterError");

    const detailsModal = document.getElementById(
        "appointmentDetailsModal"
    );

    const manageModal = document.getElementById(
        "appointmentManageModal"
    );

    const detailsContent = document.getElementById(
        "appointmentDetailsContent"
    );

    const manageBookingId = document.getElementById(
        "manageBookingId"
    );

    const exportButton = document.getElementById(
        "exportAppointmentsBtn"
    );

    const confirmButton = document.getElementById(
        "confirmAppointmentBtn"
    );

    const completeButton = document.getElementById(
        "completeAppointmentBtn"
    );

    const rescheduleButton = document.getElementById(
        "rescheduleAppointmentBtn"
    );

    const cancelButton = document.getElementById(
        "cancelAppointmentBtn"
    );

    let selectedBookingId = null;

    let activeModal = null;

    let previousFocusedElement = null;


    // Notification helper

    function notify(message, type = "info") {

        if (typeof window.showToast === "function") {

            window.showToast(message, type);

        } else {

            window.alert(message);

        }

    }


    // Display filter errors

    function showFilterError(message) {

        if (!filterError) {

            return;

        }

        filterError.textContent = message;

        filterError.hidden = false;

    }


    function clearFilterError() {

        if (!filterError) {

            return;

        }

        filterError.textContent = "";

        filterError.hidden = true;

    }


    // Validate appointment filters

    function validateFilters() {

        clearFilterError();

        if (searchInput) {

            searchInput.value = searchInput.value.trim();

            if (searchInput.value.length > 150) {

                showFilterError(
                    "Search text cannot exceed 150 characters."
                );

                searchInput.focus();

                return false;

            }

        }

        if (fromDate && toDate) {

            if (
                fromDate.value &&
                toDate.value &&
                fromDate.value > toDate.value
            ) {

                showFilterError(
                    "From Date cannot be later than To Date."
                );

                toDate.focus();

                return false;

            }

        }

        return true;

    }


    // Synchronize date range

    function synchronizeDates() {

        if (!fromDate || !toDate) {

            return;

        }

        if (fromDate.value) {

            toDate.min = fromDate.value;

        } else {

            toDate.removeAttribute("min");

        }

        if (toDate.value) {

            fromDate.max = toDate.value;

        } else {

            fromDate.removeAttribute("max");

        }

    }


    if (fromDate) {

        fromDate.addEventListener("change", function () {

            clearFilterError();

            synchronizeDates();

            validateFilters();

        });

    }


    if (toDate) {

        toDate.addEventListener("change", function () {

            clearFilterError();

            synchronizeDates();

            validateFilters();

        });

    }


    if (searchInput) {

        searchInput.addEventListener("input", function () {

            clearFilterError();

        });

    }


    synchronizeDates();


    // Filter form submission

    if (filterForm) {

        filterForm.addEventListener("submit", function (event) {

            if (!validateFilters()) {

                event.preventDefault();

                return;

            }

            const submitButton = filterForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {

                submitButton.dataset.originalContent =
                    submitButton.innerHTML;

                submitButton.disabled = true;

                submitButton.innerHTML =
                    '<i class="fa-solid fa-spinner fa-spin"></i> Applying...';

            }

        });

    }


    // Open appointment modal

    function openModal(modal) {

        if (!modal || modal.open) {

            return;

        }

        if (activeModal && activeModal.open) {

            activeModal.close();

        }

        previousFocusedElement = document.activeElement;

        modal.showModal();

        activeModal = modal;

    }


    // Close appointment modal

    function closeModal(modal) {

        if (!modal || !modal.open) {

            return;

        }

        modal.close();

    }


    // Modal close buttons

    document.querySelectorAll("[data-close-modal]")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                const modalId = button.dataset.closeModal;

                const modal = document.getElementById(modalId);

                closeModal(modal);

            });

        });


    // Modal backdrop and focus handling

    [detailsModal, manageModal].forEach(function (modal) {

        if (!modal) {

            return;

        }

        modal.addEventListener("click", function (event) {

            if (event.target !== modal) {

                return;

            }

            const bounds = modal.getBoundingClientRect();

            const outside =
                event.clientX < bounds.left ||
                event.clientX > bounds.right ||
                event.clientY < bounds.top ||
                event.clientY > bounds.bottom;

            if (outside) {

                closeModal(modal);

            }

        });


        modal.addEventListener("close", function () {

            if (activeModal === modal) {

                activeModal = null;

                selectedBookingId = null;

                if (
                    previousFocusedElement &&
                    previousFocusedElement.isConnected
                ) {

                    previousFocusedElement.focus();

                }

                previousFocusedElement = null;

            }

        });

    });


    // Display a safe placeholder message

    function showDetailsPlaceholder(bookingId) {

        if (!detailsContent) {

            return;

        }

        detailsContent.replaceChildren();

        const container = document.createElement("div");

        container.className = "empty-state";

        const icon = document.createElement("i");

        icon.className = "fa-regular fa-calendar-check";

        const heading = document.createElement("h3");

        heading.textContent = bookingId;

        const message = document.createElement("p");

        message.textContent =
            "Complete appointment details will be available after backend integration.";

        container.append(icon, heading, message);

        detailsContent.appendChild(container);

    }


    // View appointment

    document.querySelectorAll(".action-btn.view-btn")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                if (button.disabled) {

                    return;

                }

                const bookingId = button.dataset.bookingId;

                if (!bookingId) {

                    notify("Invalid booking ID.", "error");

                    return;

                }

                showDetailsPlaceholder(bookingId);

                openModal(detailsModal);

                selectedBookingId = bookingId;

            });

        });


    // Manage appointment

    document.querySelectorAll(".action-btn.edit-btn")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                if (button.disabled) {

                    return;

                }

                const bookingId = button.dataset.bookingId;

                if (!bookingId) {

                    notify("Invalid booking ID.", "error");

                    return;

                }

                if (manageBookingId) {

                    manageBookingId.textContent =
                        "Booking ID: " + bookingId;

                }

                openModal(manageModal);

                selectedBookingId = bookingId;

            });

        });


    // Prepare management actions

    function handlePendingAction(actionName) {

        if (!selectedBookingId) {

            notify("Please select an appointment.", "error");

            return;

        }

        notify(
            actionName + " will be available after backend integration.",
            "info"
        );

    }


    if (confirmButton) {

        confirmButton.addEventListener("click", function () {

            handlePendingAction("Appointment confirmation");

        });

    }


    if (completeButton) {

        completeButton.addEventListener("click", function () {

            handlePendingAction("Appointment completion");

        });

    }


    if (rescheduleButton) {

        rescheduleButton.addEventListener("click", function () {

            handlePendingAction("Appointment rescheduling");

        });

    }


    if (cancelButton) {

        cancelButton.addEventListener("click", function () {

            handlePendingAction("Appointment cancellation");

        });

    }


    // Prepare CSV export

    if (exportButton) {

        exportButton.addEventListener("click", function () {

            notify(
                "CSV export will be available after backend integration.",
                "info"
            );

        });

    }


    // Restore filter button after browser navigation

    window.addEventListener("pageshow", function () {

        if (!filterForm) {

            return;

        }

        const submitButton = filterForm.querySelector(
            'button[type="submit"]'
        );

        if (
            submitButton &&
            submitButton.dataset.originalContent
        ) {

            submitButton.disabled = false;

            submitButton.innerHTML =
                submitButton.dataset.originalContent;

        }

    });

});

document.addEventListener("DOMContentLoaded", function () {

    const detailsModal = document.getElementById(
        "appointmentDetailsModal"
    );

    const detailsContent = document.getElementById(
        "appointmentDetailsContent"
    );

    if (!detailsModal || !detailsContent) {
        return;
    }

    let activeRequest = null;
    let lastViewButton = null;

    function escapeHtml(value) {

        const element = document.createElement("div");

        element.textContent = String(value ?? "");

        return element.innerHTML;

    }

    function formatCurrency(value) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR"
        }).format(Number(value) || 0);

    }

    function detailItem(label, value) {

        return `
            <div class="appointment-detail-item">
                <span>${escapeHtml(label)}</span>
                <strong>${escapeHtml(value || "—")}</strong>
            </div>
        `;

    }

    function showLoading() {

        detailsContent.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-spinner fa-spin"></i>
                <h3>Loading appointment...</h3>
                <p>Please wait.</p>
            </div>
        `;

    }

    function showError(message) {

        detailsContent.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-circle-exclamation"></i>
                <h3>Unable to load appointment</h3>
                <p>${escapeHtml(message)}</p>
            </div>
        `;

    }

    function renderAppointment(data) {

        const customer = data.customer;
        const payment = data.payment;

        const validStatuses = [
            "pending",
            "confirmed",
            "completed",
            "cancelled",
            "rescheduled"
        ];

        const statusClass = validStatuses.includes(
            data.status_code
        ) ? data.status_code : "";

        const serviceRows = data.services.map(service => `
            <tr>
                <td>${escapeHtml(service.name)}</td>
                <td>${escapeHtml(service.duration)} min</td>
                <td>${formatCurrency(service.price)}</td>
            </tr>
        `).join("");

        detailsContent.innerHTML = `

            <div class="details-booking-header">

                <div>
                    <small>Booking ID</small>
                    <h3>${escapeHtml(data.booking_id)}</h3>
                </div>

                <span class="status-badge ${statusClass}">
                    ${escapeHtml(data.status)}
                </span>

            </div>

            <section class="appointment-detail-section">

                <h3>
                    <i class="fa-regular fa-user"></i>
                    Customer Information
                </h3>

                <div class="appointment-detail-grid">

                    ${detailItem("Full Name", customer.full_name)}

                    ${detailItem(
                        "Phone Number",
                        customer.country_code + " " + customer.phone
                    )}

                    ${detailItem("Email", customer.email)}

                    ${detailItem(
                        "Suggestions",
                        data.suggestions || "No suggestions"
                    )}

                </div>

            </section>

            <section class="appointment-detail-section">

                <h3>
                    <i class="fa-regular fa-calendar-check"></i>
                    Appointment Information
                </h3>

                <div class="appointment-detail-grid">

                    ${detailItem("Employee", data.employee)}

                    ${detailItem("Date", data.appointment_date)}

                    ${detailItem(
                        "Time",
                        data.appointment_time + " - " + data.end_time
                    )}

                    ${detailItem(
                        "Duration",
                        data.duration + " minutes"
                    )}

                    ${detailItem("Booked On", data.created_at)}

                    ${detailItem(
                        "Reschedule Count",
                        String(data.reschedule_count)
                    )}

                </div>

            </section>

            <section class="appointment-detail-section">

                <h3>
                    <i class="fa-solid fa-scissors"></i>
                    Selected Services
                </h3>

                <div class="table-responsive">

                    <table class="details-service-table">

                        <thead>
                            <tr>
                                <th>Service</th>
                                <th>Duration</th>
                                <th>Price</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${serviceRows || `
                                <tr>
                                    <td colspan="3">
                                        No services found.
                                    </td>
                                </tr>
                            `}
                        </tbody>

                    </table>

                </div>

            </section>

            <section class="appointment-detail-section">

                <h3>
                    <i class="fa-solid fa-wallet"></i>
                    Payment Information
                </h3>

                <div class="appointment-detail-grid">

                    ${detailItem("Payment Method", payment.method)}

                    ${detailItem("Payment Status", payment.status)}

                    ${detailItem(
                        "Transaction ID",
                        payment.transaction_id || "Not available"
                    )}

                    ${detailItem(
                        "Service Amount",
                        formatCurrency(payment.service_amount)
                    )}

                    ${detailItem(
                        "Booking Fee",
                        formatCurrency(payment.booking_fee)
                    )}

                </div>

                <div class="details-total-amount">

                    <span>Total Amount</span>

                    <strong>
                        ${formatCurrency(payment.total_amount)}
                    </strong>

                </div>

            </section>

        `;

    }

    async function loadAppointment(button) {

        const url = button.dataset.detailsUrl;

        if (!url) {
            return;
        }

        if (activeRequest) {
            activeRequest.abort();
        }

        const controller = new AbortController();

        activeRequest = controller;
        lastViewButton = button;

        showLoading();

        if (!detailsModal.open) {
            detailsModal.showModal();
        }

        try {

            const response = await fetch(url, {

                method: "GET",

                credentials: "same-origin",

                headers: {
                    "Accept": "application/json"
                },

                signal: controller.signal

            });

            if (response.redirected) {
                throw new Error(
                    "Your session may have expired. Please log in again."
                );
            }

            if (response.status === 404) {
                throw new Error("Appointment not found.");
            }

            if (!response.ok) {
                throw new Error(
                    "Unable to retrieve appointment details."
                );
            }

            const result = await response.json();

            if (!result.success) {
                throw new Error(
                    result.message || "Appointment not found."
                );
            }

            if (
                activeRequest === controller &&
                detailsModal.open
            ) {
                renderAppointment(result.appointment);
            }

        } catch (error) {

            if (
                error.name !== "AbortError" &&
                activeRequest === controller &&
                detailsModal.open
            ) {
                showError(error.message);
            }

        } finally {

            if (activeRequest === controller) {
                activeRequest = null;
            }

        }

    }

    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            ".view-btn[data-details-url]"
        );

        if (!button || button.disabled) {
            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();

        loadAppointment(button);

    }, true);

    detailsModal.addEventListener("close", function () {

        if (activeRequest) {
            activeRequest.abort();
            activeRequest = null;
        }

        if (lastViewButton) {
            lastViewButton.focus();
            lastViewButton = null;
        }

    });

});

document.addEventListener("DOMContentLoaded", function () {

    const modal = document.getElementById(
        "appointmentManageModal"
    );

    const bookingIdElement = document.getElementById(
        "manageBookingId"
    );

    const currentStatus = document.getElementById(
        "manageCurrentStatus"
    );

    const statusMessage = document.getElementById(
        "manageStatusMessage"
    );

    const confirmButton = document.getElementById(
        "confirmAppointmentBtn"
    );

    const completeButton = document.getElementById(
        "completeAppointmentBtn"
    );

    const form = document.getElementById(
        "appointmentStatusForm"
    );

    if (
        !modal ||
        !bookingIdElement ||
        !currentStatus ||
        !statusMessage ||
        !confirmButton ||
        !completeButton ||
        !form
    ) {
        return;
    }

    let selectedBooking = null;
    let selectedButton = null;
    let isUpdating = false;

    const statusLabels = {

        pending: "Pending",

        confirmed: "Confirmed",

        completed: "Completed",

        cancelled: "Cancelled",

        rescheduled: "Rescheduled"

    };

    function showMessage(message, type) {

        statusMessage.textContent = message;

        statusMessage.className =
            "manage-status-message " + type;

        statusMessage.hidden = false;

    }

    function clearMessage() {

        statusMessage.textContent = "";

        statusMessage.hidden = true;

    }

    function updateButtons() {

        const status = selectedBooking
            ? selectedBooking.status
            : "";

        confirmButton.disabled =
            isUpdating || status !== "pending";

        completeButton.disabled =
            isUpdating ||
            !["confirmed", "rescheduled"].includes(status);

    }

    function displayStatus(status) {

        const safeStatus = Object.hasOwn(
            statusLabels,
            status
        ) ? status : "";

        currentStatus.textContent =
            statusLabels[safeStatus] || "Unknown";

        currentStatus.className =
            "status-badge " + safeStatus;

    }

    function openManageModal(button) {

        if (isUpdating) {
            return;
        }

        selectedButton = button;

        selectedBooking = {

            id: button.dataset.bookingId,

            status: button.dataset.status,

            url: button.dataset.updateUrl

        };

        bookingIdElement.textContent =
            selectedBooking.id;

        displayStatus(selectedBooking.status);

        clearMessage();

        updateButtons();

        if (!modal.open) {
            modal.showModal();
        }

    }

    async function updateAppointment(action) {

        if (!selectedBooking || isUpdating) {
            return;
        }

        const confirmationMessage = action === "confirm"
            ? "Are you sure you want to confirm this appointment?"
            : "Are you sure the salon service has been completed?";

        if (!window.confirm(confirmationMessage)) {
            return;
        }

        const csrfInput = form.querySelector(
            "[name=csrfmiddlewaretoken]"
        );

        if (!csrfInput) {

            showMessage(
                "Security token missing. Refresh the page.",
                "error"
            );

            return;

        }

        isUpdating = true;

        updateButtons();

        clearMessage();

        showMessage(
            "Updating appointment. Please wait...",
            "info"
        );

        try {

            const response = await fetch(
                selectedBooking.url,
                {

                    method: "POST",

                    credentials: "same-origin",

                    headers: {

                        "Content-Type": "application/json",

                        "Accept": "application/json",

                        "X-CSRFToken": csrfInput.value

                    },

                    body: JSON.stringify({
                        action: action
                    })

                }
            );

            if (response.redirected) {

                throw new Error(
                    "Your session has expired. Please log in again."
                );

            }

            if (response.status === 403) {

                throw new Error(
                    "Access denied. Refresh the page and try again."
                );

            }

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message ||
                    "Unable to update appointment."
                );

            }

            selectedBooking.status =
                result.status_code ||
                (action === "confirm"
                    ? "confirmed"
                    : "completed");

            displayStatus(selectedBooking.status);

            showMessage(
                result.message,
                "success"
            );

            window.setTimeout(function () {

                window.location.reload();

            }, 1000);

        } catch (error) {

            showMessage(
                error.message ||
                "Something went wrong. Please try again.",
                "error"
            );

            isUpdating = false;

            updateButtons();

        }

    }

    document.addEventListener("click", function (event) {

        const manageButton = event.target.closest(
            ".edit-btn[data-update-url]"
        );

        if (manageButton && !manageButton.disabled) {

            event.preventDefault();

            event.stopImmediatePropagation();

            openManageModal(manageButton);

            return;

        }

        const actionButton = event.target.closest(
            "#confirmAppointmentBtn, #completeAppointmentBtn"
        );

        if (actionButton && !actionButton.disabled) {

            event.preventDefault();

            event.stopImmediatePropagation();

            const action =
                actionButton.id === "confirmAppointmentBtn"
                    ? "confirm"
                    : "complete";

            updateAppointment(action);

        }

    }, true);

    modal.addEventListener("cancel", function (event) {

        if (isUpdating) {
            event.preventDefault();
        }

    });

    modal.addEventListener("click", function (event) {

        if (!isUpdating) {
            return;
        }

        const closeButton = event.target.closest(
            "[data-close-modal]"
        );

        if (closeButton || event.target === modal) {

            event.preventDefault();

            event.stopImmediatePropagation();

        }

    }, true);

    modal.addEventListener("close", function () {

        if (selectedButton) {

            selectedButton.focus();

            selectedButton = null;

        }

        if (!isUpdating) {

            selectedBooking = null;

            clearMessage();

        }

    });

});

document.addEventListener("DOMContentLoaded", function () {

    const modal = document.getElementById(
        "appointmentManageModal"
    );

    const cancelButton = document.getElementById(
        "cancelAppointmentBtn"
    );

    const confirmButton = document.getElementById(
        "confirmAppointmentBtn"
    );

    const completeButton = document.getElementById(
        "completeAppointmentBtn"
    );

    const rescheduleButton = document.getElementById(
        "rescheduleAppointmentBtn"
    );

    const currentStatus = document.getElementById(
        "manageCurrentStatus"
    );

    const statusMessage = document.getElementById(
        "manageStatusMessage"
    );

    const form = document.getElementById(
        "appointmentStatusForm"
    );

    if (
        !modal ||
        !cancelButton ||
        !confirmButton ||
        !completeButton ||
        !rescheduleButton ||
        !currentStatus ||
        !statusMessage ||
        !form
    ) {
        return;
    }

    let selectedAppointment = null;

    let isCancelling = false;

    function showMessage(message, type) {

        statusMessage.textContent = message;

        statusMessage.className =
            "manage-status-message " + type;

        statusMessage.hidden = false;

    }

    function isFutureAppointment() {

        if (!selectedAppointment) {
            return false;
        }

        const appointmentStart = new Date(

            selectedAppointment.date +
            "T" +
            selectedAppointment.time +
            ":00+05:30"

        );

        return (
            !Number.isNaN(appointmentStart.getTime()) &&
            appointmentStart.getTime() > Date.now()
        );

    }

    function canCancelAppointment() {

        if (!selectedAppointment || isCancelling) {
            return false;
        }

        const validStatuses = [

            "pending",

            "confirmed",

            "rescheduled"

        ];

        return (

            validStatuses.includes(
                selectedAppointment.status
            ) &&

            selectedAppointment.paymentStatus !== "paid" &&

            isFutureAppointment()

        );

    }

    function updateCancelButton() {

        cancelButton.disabled =
            !canCancelAppointment();

        if (!selectedAppointment) {
            return;
        }

        if (selectedAppointment.paymentStatus === "paid") {

            cancelButton.title =
                "Refund required before cancellation.";

        } else if (!isFutureAppointment()) {

            cancelButton.title =
                "Past or started appointments cannot be cancelled.";

        } else if (!canCancelAppointment()) {

            cancelButton.title =
                "This appointment cannot be cancelled.";

        } else {

            cancelButton.title =
                "Cancel this appointment.";

        }

    }

    function disableAllActions() {

        confirmButton.disabled = true;

        completeButton.disabled = true;

        cancelButton.disabled = true;

        rescheduleButton.disabled = true;

    }

    function restoreActions() {

        if (!selectedAppointment) {
            return;
        }

        confirmButton.disabled =
            selectedAppointment.status !== "pending";

        completeButton.disabled =
            !["confirmed", "rescheduled"].includes(
                selectedAppointment.status
            );

        rescheduleButton.disabled = true;

        updateCancelButton();

    }

    function selectAppointment(button) {

        if (isCancelling) {
            return;
        }

        selectedAppointment = {

            id: button.dataset.bookingId,

            status: button.dataset.status,

            paymentStatus: button.dataset.paymentStatus,

            date: button.dataset.appointmentDate,

            time: button.dataset.appointmentTime,

            cancelUrl: button.dataset.cancelUrl

        };

        updateCancelButton();

    }

    async function cancelAppointment() {

        if (!canCancelAppointment()) {

            showMessage(
                "This appointment cannot be cancelled.",
                "error"
            );

            return;

        }

        const confirmed = window.confirm(

            "Are you sure you want to cancel appointment " +

            selectedAppointment.id +

            "?\n\nThe reserved time slot will be released."

        );

        if (!confirmed) {
            return;
        }

        const csrfInput = form.querySelector(
            "[name=csrfmiddlewaretoken]"
        );

        if (!csrfInput) {

            showMessage(
                "Security token missing. Refresh the page.",
                "error"
            );

            return;

        }

        isCancelling = true;

        disableAllActions();

        showMessage(
            "Cancelling appointment. Please wait...",
            "info"
        );

        try {

            const response = await fetch(

                selectedAppointment.cancelUrl,

                {

                    method: "POST",

                    credentials: "same-origin",

                    headers: {

                        "Content-Type": "application/json",

                        "Accept": "application/json",

                        "X-CSRFToken": csrfInput.value

                    },

                    body: JSON.stringify({})

                }

            );

            if (response.redirected) {

                throw new Error(
                    "Your session has expired. Please log in again."
                );

            }

            if (response.status === 403) {

                throw new Error(
                    "Access denied. Refresh the page and try again."
                );

            }

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(

                    result.message ||

                    "Unable to cancel appointment."

                );

            }

            selectedAppointment.status = "cancelled";

            currentStatus.textContent = "Cancelled";

            currentStatus.className =
                "status-badge cancelled";

            disableAllActions();

            showMessage(
                result.message,
                "success"
            );

            window.setTimeout(function () {

                window.location.reload();

            }, 1200);

        } catch (error) {

            isCancelling = false;

            showMessage(

                error.message ||

                "Something went wrong. Please try again.",

                "error"

            );

            restoreActions();

        }

    }

    document.addEventListener("click", function (event) {

        const manageButton = event.target.closest(
            ".edit-btn[data-cancel-url]"
        );

        if (manageButton && !manageButton.disabled) {

            selectAppointment(manageButton);

        }

    }, true);

    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            "#cancelAppointmentBtn"
        );

        if (!button || button.disabled) {
            return;
        }

        event.preventDefault();

        event.stopImmediatePropagation();

        cancelAppointment();

    }, true);

    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            "#confirmAppointmentBtn, #completeAppointmentBtn"
        );

        if (button && !button.disabled) {

            cancelButton.disabled = true;

        }

    }, true);

    modal.addEventListener("cancel", function (event) {

        if (isCancelling) {

            event.preventDefault();

        }

    });

    modal.addEventListener("click", function (event) {

        if (!isCancelling) {
            return;
        }

        const closeButton = event.target.closest(
            "[data-close-modal]"
        );

        if (closeButton || event.target === modal) {

            event.preventDefault();

            event.stopImmediatePropagation();

        }

    }, true);

    modal.addEventListener("close", function () {

        if (!isCancelling) {

            selectedAppointment = null;

            cancelButton.disabled = true;

        }

    });

});

document.addEventListener("DOMContentLoaded", function () {

    const modal = document.getElementById(
        "appointmentManageModal"
    );

    const bookingIdElement = document.getElementById(
        "manageBookingId"
    );

    const rescheduleButton = document.getElementById(
        "rescheduleAppointmentBtn"
    );

    const statusMessage = document.getElementById(
        "manageStatusMessage"
    );

    if (
        !modal ||
        !bookingIdElement ||
        !rescheduleButton ||
        !statusMessage
    ) {
        return;
    }

    function getSelectedAppointment() {

        const bookingId =
            bookingIdElement.textContent.trim();

        return Array.from(

            document.querySelectorAll(
                ".edit-btn[data-reschedule-url]"
            )

        ).find(button =>

            button.dataset.bookingId === bookingId

        );

    }

    function canReschedule(button) {

        if (!button) {
            return false;
        }

        const validStatuses = [

            "pending",

            "confirmed",

            "rescheduled"

        ];

        const appointmentStart = new Date(

            button.dataset.appointmentDate +

            "T" +

            button.dataset.appointmentTime +

            ":00+05:30"

        );

        return (

            validStatuses.includes(
                button.dataset.status
            )

            && button.dataset.employeeAvailable === "true"

            && !Number.isNaN(
                appointmentStart.getTime()
            )

            && appointmentStart.getTime() > Date.now()

        );

    }

    function updateRescheduleButton() {

        const selected = getSelectedAppointment();

        const busy = (

            !statusMessage.hidden

            && (

                statusMessage.classList.contains("info")

                || statusMessage.classList.contains("success")

            )

        );

        rescheduleButton.disabled = (

            !modal.open

            || busy

            || !canReschedule(selected)

        );

        rescheduleButton.title = (

            rescheduleButton.disabled

                ? "This appointment cannot be rescheduled."

                : "Change appointment date and time."

        );

    }

    const observer = new MutationObserver(

        updateRescheduleButton

    );

    observer.observe(modal, {

        attributes: true,

        attributeFilter: ["open"]

    });

    observer.observe(bookingIdElement, {

        childList: true,

        characterData: true,

        subtree: true

    });

    observer.observe(statusMessage, {

        attributes: true,

        attributeFilter: ["class", "hidden"],

        childList: true

    });

    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            "#rescheduleAppointmentBtn"
        );

        if (!button || button.disabled) {
            return;
        }

        event.preventDefault();

        event.stopImmediatePropagation();

        updateRescheduleButton();

        if (button.disabled) {
            return;
        }

        const selected = getSelectedAppointment();

        if (canReschedule(selected)) {

            window.location.assign(
                selected.dataset.rescheduleUrl
            );

        }

    }, true);

    modal.addEventListener("close", function () {

        rescheduleButton.disabled = true;

    });

    updateRescheduleButton();

});
