
document.addEventListener("DOMContentLoaded", function () {

    const $ = id => document.getElementById(id);

    const calendarDays = $("calendarDays");
    const prevMonth = $("prevMonth");
    const nextMonth = $("nextMonth");
    const continueBtn = $("continueBtn");
    const rescheduleModal = $("rescheduleModal");
    const confirmRescheduleBtn = $("confirmRescheduleBtn");
    const rescheduleReason = $("rescheduleReason");

    let requestedBookingId = new URLSearchParams(
        window.location.search
    ).get("booking_id");

    let currentBooking = null;
    let chosenDate = null;
    let chosenTime = null;
    let availableSlots = [];

    let isLoadingBooking = false;
    let isLoadingSlots = false;
    let isSubmitting = false;
    let submissionBlocked = false;

    let slotController = null;
    let slotRequestId = 0;

    function getToday() {

        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const values = {};

        parts.forEach(part => {
            values[part.type] = part.value;
        });

        return `${values.year}-${values.month}-${values.day}`;
    }

    let today = getToday();

    let calendarYear = Number(today.split("-")[0]);
    let calendarMonth = Number(today.split("-")[1]) - 1;

    function setText(id, value) {

        $(id).textContent = value ?? "-";
    }

    function formatAmount(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    }

    function formatDate(value) {

        if (!value) return "Not selected";

        const [year, month, day] = value.split("-").map(Number);

        return new Date(
            year,
            month - 1,
            day
        ).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function formatTime(minutes) {

        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;

        const period = hours >= 12 ? "PM" : "AM";

        return `${hours % 12 || 12}:${String(mins).padStart(2, "0")} ${period}`;
    }

    function dateKey(year, month, day) {

        return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    function statusClass(status) {

        return String(status || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "-");
    }

    function getCSRFToken() {

        return document.querySelector(
            '[name="csrfmiddlewaretoken"]'
        )?.value || "";
    }

    function bookingEndpoint() {

        return `/api/bookings/${encodeURIComponent(requestedBookingId)}/`;
    }

    function bookingPage() {

        return `/my-booking/?booking_id=${encodeURIComponent(requestedBookingId)}`;
    }

    function canReschedule(booking) {

        if (!booking || !booking.date || !booking.timeValue) {
            return false;
        }

        const status = statusClass(booking.status);

        if (!["pending", "confirmed", "rescheduled"].includes(status)) {
            return false;
        }

        const start = new Date(
            `${booking.date}T${booking.timeValue}:00+05:30`
        );

        return Number.isFinite(start.getTime())
            && start.getTime() > Date.now();
    }

    function canSubmit() {

        return Boolean(
            currentBooking &&
            canReschedule(currentBooking) &&
            chosenDate &&
            chosenTime &&
            chosenTime.available &&
            !chosenTime.is_original &&
            !isLoadingBooking &&
            !isLoadingSlots &&
            !isSubmitting &&
            !submissionBlocked
        );
    }

    function updateControls() {

        continueBtn.disabled = !canSubmit();
        confirmRescheduleBtn.disabled = !canSubmit();

        rescheduleReason.disabled = isSubmitting || submissionBlocked;

        $("retrySlotsBtn").disabled = isLoadingSlots || isSubmitting;

        $("refreshSlotsBtn").disabled = isLoadingSlots || isSubmitting;

        renderCalendar();
        renderTimeSlots();
    }

    function updateBackLinks() {

        if (!requestedBookingId) return;

        [
            "headerBackBtn",
            "backToBookingBtn",
            "ineligibleBackBtn",
            "checkBookingBtn"
        ].forEach(id => {

            $(id).href = bookingPage();
        });
    }

    function hideBookingSections() {

        $("loadingBooking").hidden = true;
        $("bookingError").hidden = true;
        $("emptyBooking").hidden = true;
        $("ineligibleBooking").hidden = true;
        $("rescheduleContent").hidden = true;
    }

    function showBookingError(message) {

        hideBookingSections();

        setText("bookingErrorMessage", message);

        $("bookingError").hidden = false;
    }

    function showIneligible(message) {

        hideBookingSections();

        setText("ineligibleMessage", message);

        $("ineligibleBooking").hidden = false;
    }

    function clearRescheduleError() {

        $("rescheduleError").hidden = true;
        $("refreshSlotsBtn").hidden = true;
        $("checkBookingBtn").hidden = true;

        setText("rescheduleErrorMessage", "");
        setText("message", "");

        $("message").className = "";
    }

    function showRescheduleError(message, refreshSlots = false) {

        setText("rescheduleErrorMessage", message);

        $("rescheduleError").hidden = false;
        $("refreshSlotsBtn").hidden = !refreshSlots;
        $("checkBookingBtn").hidden = false;
    }

    function displayBooking(booking) {

        currentBooking = booking;

        requestedBookingId = booking.bookingId;

        updateBackLinks();

        setText("bookingId", booking.bookingId);
        setText("bookingStatus", booking.status);

        $("bookingStatus").className = statusClass(
            booking.status
        );

        setText("customerName", booking.customer.fullName);

        setText(
            "selectedServices",
            booking.services.map(service => service.name).join(", ")
        );

        setText("selectedStylist", booking.stylist);
        setText("currentDate", formatDate(booking.date));
        setText("currentTime", booking.time);
        setText("currentEndTime", booking.endTime);

        setText(
            "totalDuration",
            `${booking.duration} minutes`
        );

        setText("paymentMethod", booking.payment.method);
        setText("paymentStatus", booking.payment.status);

        $("paymentStatus").className = statusClass(
            booking.payment.status
        );

        setText(
            "rescheduleCount",
            booking.rescheduleCount || 0
        );

        setText(
            "currentAmount",
            formatAmount(booking.payment.totalAmount)
        );

        setText("previousDate", formatDate(booking.date));
        setText("previousTime", booking.time);

        setText(
            "originalAmount",
            formatAmount(booking.payment.totalAmount)
        );

        setText("rescheduleFee", formatAmount(0));
        setText("additionalCharges", formatAmount(0));
        setText("amountPayable", formatAmount(0));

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

            console.warn(error);
        }

        window.history.replaceState(
            null,
            "",
            `/reschedule/?booking_id=${encodeURIComponent(booking.bookingId)}`
        );

        hideBookingSections();

        if (!canReschedule(booking)) {

            showIneligible(
                "Only active appointments that have not started can be rescheduled."
            );

            return;
        }

        const [year, month] = booking.date.split("-").map(Number);

        calendarYear = year;
        calendarMonth = month - 1;

        $("rescheduleContent").hidden = false;

        $("selectDateNotice").hidden = false;
        $("slotContent").hidden = true;
        $("slotError").hidden = true;
        $("noSlots").hidden = true;

        updateSummary();
    }

    async function loadBooking() {

        if (isLoadingBooking || isSubmitting) return;

        isLoadingBooking = true;

        if (slotController) {
            slotController.abort();
        }

        slotRequestId++;

        isLoadingSlots = false;

        currentBooking = null;
        chosenDate = null;
        chosenTime = null;
        availableSlots = [];

        submissionBlocked = false;

        clearRescheduleError();

        hideBookingSections();

        $("loadingBooking").hidden = false;
        $("retryBookingBtn").disabled = true;
        $("loadingSlots").hidden = true;

        updateControls();

        try {

            const endpoint = requestedBookingId
                ? bookingEndpoint()
                : "/api/bookings/latest/";

            const response = await fetch(endpoint, {
                method: "GET",
                cache: "no-store",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (response.status === 404) {

                hideBookingSections();

                $("emptyBooking").hidden = false;

                return;
            }

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message ||
                    data.error ||
                    "Unable to retrieve appointment."
                );
            }

            const booking = data.booking;

            if (
                !booking ||
                !booking.bookingId ||
                !booking.customer ||
                !booking.payment ||
                !Array.isArray(booking.services) ||
                !booking.services.length ||
                !Number.isInteger(Number(booking.duration)) ||
                Number(booking.duration) <= 0 ||
                (requestedBookingId &&
                    booking.bookingId !== requestedBookingId)
            ) {

                throw new Error("Invalid booking information.");
            }

            displayBooking(booking);

        } catch (error) {

            console.error(error);

            showBookingError(
                error.message || "Unable to load your appointment."
            );

        } finally {

            isLoadingBooking = false;

            $("retryBookingBtn").disabled = false;

            updateControls();
        }
    }

    function renderCalendar() {

        today = getToday();

        const firstDay = new Date(
            calendarYear,
            calendarMonth,
            1
        );

        const daysInMonth = new Date(
            calendarYear,
            calendarMonth + 1,
            0
        ).getDate();

        setText(
            "monthYear",
            firstDay.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric"
            })
        );

        calendarDays.replaceChildren();

        const locked = (
            !currentBooking ||
            isLoadingBooking ||
            isSubmitting ||
            submissionBlocked
        );

        for (let i = 0; i < firstDay.getDay(); i++) {

            const empty = document.createElement("div");

            empty.className = "calendar-day empty";

            calendarDays.appendChild(empty);
        }

        for (let day = 1; day <= daysInMonth; day++) {

            const date = dateKey(
                calendarYear,
                calendarMonth,
                day
            );

            const button = document.createElement("button");

            button.type = "button";
            button.className = "calendar-day";
            button.textContent = day;

            button.disabled = date < today || locked;

            button.setAttribute(
                "aria-label",
                formatDate(date)
            );

            button.setAttribute(
                "aria-pressed",
                String(date === chosenDate)
            );

            if (date === today) {

                button.classList.add("today");
            }

            if (date === chosenDate) {

                button.classList.add("selected");
            }

            button.addEventListener("click", function () {

                if (locked || isSubmitting || submissionBlocked) {
                    return;
                }

                if (chosenDate === date) return;

                chosenDate = date;
                chosenTime = null;

                clearRescheduleError();

                loadSlots();
            });

            calendarDays.appendChild(button);
        }

        const currentMonth = today.slice(0, 7);

        const displayedMonth = dateKey(
            calendarYear,
            calendarMonth,
            1
        ).slice(0, 7);

        prevMonth.disabled = (
            locked ||
            displayedMonth <= currentMonth
        );

        nextMonth.disabled = locked;
    }

    prevMonth.addEventListener("click", function () {

        if (prevMonth.disabled) return;

        calendarMonth--;

        if (calendarMonth < 0) {

            calendarMonth = 11;
            calendarYear--;
        }

        renderCalendar();
    });

    nextMonth.addEventListener("click", function () {

        if (nextMonth.disabled) return;

        calendarMonth++;

        if (calendarMonth > 11) {

            calendarMonth = 0;
            calendarYear++;
        }

        renderCalendar();
    });

    async function fetchSlots(date, signal) {

        const params = new URLSearchParams({
            date: date
        });

        const response = await fetch(
            `${bookingEndpoint()}reschedule-slots/?${params}`,
            {
                method: "GET",
                cache: "no-store",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json"
                },
                signal: signal
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                data.error ||
                "Unable to retrieve available slots."
            );
        }

        if (
            data.booking_id !== requestedBookingId ||
            data.date !== date ||
            Number(data.total_duration) !== Number(currentBooking.duration) ||
            !Array.isArray(data.slots)
        ) {

            throw new Error(
                "Invalid slot information. Please reload your appointment."
            );
        }

        return data;
    }

    async function loadSlots() {

        if (
            !currentBooking ||
            !chosenDate ||
            isSubmitting ||
            submissionBlocked
        ) return;

        if (slotController) {

            slotController.abort();
        }

        slotController = new AbortController();

        const requestId = ++slotRequestId;
        const requestedDate = chosenDate;

        isLoadingSlots = true;

        chosenTime = null;
        availableSlots = [];

        $("selectDateNotice").hidden = true;
        $("loadingSlots").hidden = false;
        $("slotError").hidden = true;
        $("slotContent").hidden = true;
        $("noSlots").hidden = true;

        setText("slotMessage", "");

        $("slotMessage").className = "";

        updateSummary();

        try {

            const data = await fetchSlots(
                requestedDate,
                slotController.signal
            );

            if (requestId !== slotRequestId) return;

            availableSlots = data.slots;

            setText(
                "workingHours",
                `Salon Working Hours: ${data.opening_time} - ${data.closing_time}`
            );

            const count = availableSlots.filter(
                slot => slot.available && !slot.is_original
            ).length;

            $("slotContent").hidden = false;

            $("noSlots").hidden = count !== 0;

            if (count > 0) {

                setText(
                    "slotMessage",
                    `${count} available time slot${count === 1 ? "" : "s"} found.`
                );

                $("slotMessage").className = "success";

            } else {

                setText(
                    "slotMessage",
                    "Please select another appointment date."
                );

                $("slotMessage").className = "error";
            }

        } catch (error) {

            if (
                error.name === "AbortError" ||
                requestId !== slotRequestId
            ) return;

            console.error(error);

            $("slotError").hidden = false;

            setText(
                "slotErrorMessage",
                error.message || "Unable to load available slots."
            );

        } finally {

            if (requestId === slotRequestId) {

                isLoadingSlots = false;

                $("loadingSlots").hidden = true;

                updateSummary();
            }
        }
    }

    function renderTimeSlots() {

        const morning = $("morningSlots");
        const afternoon = $("afternoonSlots");
        const evening = $("eveningSlots");

        morning.replaceChildren();
        afternoon.replaceChildren();
        evening.replaceChildren();

        availableSlots.forEach(slot => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "time-slot";
            button.textContent = slot.time;

            const selected = (
                chosenTime &&
                chosenTime.value === slot.value
            );

            button.disabled = (
                !slot.available ||
                slot.is_original ||
                isLoadingSlots ||
                isSubmitting ||
                submissionBlocked
            );

            if (slot.is_original) {

                button.classList.add("original");

                button.title = "Your original appointment time";

                button.setAttribute(
                    "aria-label",
                    `${slot.time}, original appointment`
                );

            } else if (!slot.available) {

                button.classList.add("booked");

                button.title = "Unavailable time slot";

            } else if (selected) {

                button.classList.add("selected");
            }

            button.setAttribute(
                "aria-pressed",
                String(Boolean(selected))
            );

            button.addEventListener("click", function () {

                if (
                    button.disabled ||
                    isSubmitting ||
                    submissionBlocked
                ) return;

                chosenTime = slot;

                clearRescheduleError();

                updateSummary();
            });

            if (slot.minutes < 720) {

                morning.appendChild(button);

            } else if (slot.minutes < 1020) {

                afternoon.appendChild(button);

            } else {

                evening.appendChild(button);
            }
        });
    }

    function estimatedEndTime() {

        if (!chosenTime || !currentBooking) return "-";

        return formatTime(
            Number(chosenTime.minutes) +
            Number(currentBooking.duration)
        );
    }

    function updateSummary() {

        setText(
            "newDate",
            chosenDate ? formatDate(chosenDate) : "Not selected"
        );

        setText(
            "newTime",
            chosenTime ? chosenTime.time : "Not selected"
        );

        setText("newEndTime", estimatedEndTime());

        setText("rescheduleFee", formatAmount(0));
        setText("additionalCharges", formatAmount(0));
        setText("amountPayable", formatAmount(0));

        updateControls();
    }

    rescheduleReason.addEventListener("input", function () {

        setText(
            "reasonCharacterCount",
            rescheduleReason.value.length
        );
    });

    function openConfirmationModal() {

        if (!canSubmit()) {

            updateControls();

            return;
        }

        setText(
            "modalNewDate",
            formatDate(chosenDate)
        );

        setText("modalNewTime", chosenTime.time);

        setText(
            "modalNewEndTime",
            estimatedEndTime()
        );

        setText(
            "modalAdditionalCharges",
            formatAmount(0)
        );

        confirmRescheduleBtn.disabled = false;

        if (!rescheduleModal.open) {

            rescheduleModal.showModal();
        }
    }

    function closeConfirmationModal() {

        if (rescheduleModal.open) {

            rescheduleModal.close();
        }
    }

    function saveUpdatedBooking(booking) {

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

            console.warn(error);
        }
    }

    async function rescheduleAppointment() {

        if (!canSubmit()) {

            closeConfirmationModal();

            updateControls();

            return;
        }

        const csrfToken = getCSRFToken();

        if (!csrfToken) {

            closeConfirmationModal();

            showRescheduleError(
                "Security token missing. Please refresh the page."
            );

            return;
        }

        const bookingId = currentBooking.bookingId;
        const targetDate = chosenDate;
        const targetTime = chosenTime.value;

        const reason = rescheduleReason.value.trim();

        if (reason.length > 1000) {

            closeConfirmationModal();

            showRescheduleError(
                "The reason must not exceed 1000 characters."
            );

            return;
        }

        isSubmitting = true;

        closeConfirmationModal();

        clearRescheduleError();

        $("rescheduleLoading").hidden = false;

        updateControls();

        let postStarted = false;

        try {

            const latestSlots = await fetchSlots(targetDate);

            const targetSlot = latestSlots.slots.find(
                slot => slot.value === targetTime
            );

            if (
                !targetSlot ||
                !targetSlot.available ||
                targetSlot.is_original
            ) {

                availableSlots = latestSlots.slots;

                chosenTime = null;

                showRescheduleError(
                    "Your selected time slot is no longer available. Please select another time.",
                    true
                );

                return;
            }

            postStarted = true;

            const response = await fetch(
                `${bookingEndpoint()}reschedule/`,
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "X-CSRFToken": csrfToken
                    },
                    body: JSON.stringify({
                        date: targetDate,
                        time: targetTime,
                        reason: reason
                    })
                }
            );

            const data = await response.json().catch(() => null);

            if (response.status >= 500 || !data) {

                throw new Error(
                    "The rescheduling result could not be verified."
                );
            }

            if (!response.ok || !data.success) {

                if (response.status === 409) {

                    chosenTime = null;
                    availableSlots = [];

                    showRescheduleError(
                        data.message ||
                        data.error ||
                        "The selected appointment time is unavailable.",
                        true
                    );

                } else {

                    submissionBlocked = true;

                    showRescheduleError(
                        data.message ||
                        data.error ||
                        "Rescheduling was unsuccessful. Please check your appointment."
                    );
                }

                return;
            }

            const updatedBooking = data.booking;

            if (
                !updatedBooking ||
                updatedBooking.bookingId !== bookingId ||
                updatedBooking.date !== targetDate ||
                updatedBooking.timeValue !== targetTime ||
                statusClass(updatedBooking.status) !== "rescheduled"
            ) {

                throw new Error(
                    "Unable to verify the updated appointment."
                );
            }

            currentBooking = updatedBooking;

            submissionBlocked = true;

            saveUpdatedBooking(updatedBooking);

            setText(
                "message",
                "Your appointment has been rescheduled successfully."
            );

            $("message").className = "success";

            window.location.replace(
                `/my-booking/?booking_id=${encodeURIComponent(bookingId)}&action=rescheduled`
            );

        } catch (error) {

            console.error(error);

            if (postStarted) {

                submissionBlocked = true;

                showRescheduleError(
                    "We could not verify whether your appointment was updated. Please check My Booking before trying again."
                );

            } else {

                chosenTime = null;

                availableSlots = [];

                showRescheduleError(
                    error.message ||
                    "Unable to verify slot availability.",
                    true
                );
            }

        } finally {

            isSubmitting = false;

            $("rescheduleLoading").hidden = true;

            updateSummary();
        }
    }

    $("retryBookingBtn").addEventListener(
        "click",
        loadBooking
    );

    $("retrySlotsBtn").addEventListener(
        "click",
        loadSlots
    );

    $("refreshSlotsBtn").addEventListener(
        "click",
        function () {

            if (isSubmitting || submissionBlocked) return;

            clearRescheduleError();

            loadSlots();
        }
    );

    continueBtn.addEventListener(
        "click",
        openConfirmationModal
    );

    $("keepAppointmentBtn").addEventListener(
        "click",
        closeConfirmationModal
    );

    confirmRescheduleBtn.addEventListener(
        "click",
        rescheduleAppointment
    );

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            window.location.reload();
        }
    });

    updateBackLinks();

    loadBooking();

});
