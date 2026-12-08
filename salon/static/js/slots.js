
document.addEventListener("DOMContentLoaded", function () {

    const prevMonth = document.getElementById("prevMonth");
    const nextMonth = document.getElementById("nextMonth");
    const monthYear = document.getElementById("monthYear");
    const calendarDays = document.getElementById("calendarDays");

    const morningSlots = document.getElementById("morningSlots");
    const afternoonSlots = document.getElementById("afternoonSlots");
    const eveningSlots = document.getElementById("eveningSlots");

    const selectDateNotice = document.getElementById("selectDateNotice");
    const loadingSlots = document.getElementById("loadingSlots");
    const slotError = document.getElementById("slotError");
    const slotErrorMessage = document.getElementById("slotErrorMessage");
    const retryBtn = document.getElementById("retryBtn");
    const noSlots = document.getElementById("noSlots");
    const slotContent = document.getElementById("slotContent");
    const slotMessage = document.getElementById("slotMessage");
    const workingHours = document.getElementById("workingHours");

    const selectedServicesElement = document.getElementById("selectedServices");
    const selectedStylistElement = document.getElementById("selectedStylist");
    const selectedDateElement = document.getElementById("selectedDate");
    const selectedTimeElement = document.getElementById("selectedTime");
    const estimatedEndTime = document.getElementById("estimatedEndTime");

    const totalDuration = document.getElementById("totalDuration");
    const totalPrice = document.getElementById("totalPrice");
    const continueBtn = document.getElementById("continueBtn");
    const message = document.getElementById("message");

    let selectedServices = [];

    try {

        selectedServices = JSON.parse(
            sessionStorage.getItem("selectedServices") || "[]"
        );

    } catch (error) {

        selectedServices = [];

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

    const selectedStylist = sessionStorage.getItem("selectedStylist");
    const selectedStylistId = sessionStorage.getItem("selectedStylistId");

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

    const serviceIds = selectedServices.map(
        service => Number(service.id)
    );

    const duration = selectedServices.reduce(
        (total, service) => total + Number(service.duration),
        0
    );

    const amount = selectedServices.reduce(
        (total, service) => total + Number(service.price),
        0
    );

    let chosenDate = sessionStorage.getItem("selectedDate") || "";
    let chosenTime = null;
    let availableSlots = [];

    let requestController = null;
    let requestId = 0;
    let isLoading = false;
    let isChecking = false;

    function getToday() {

        return new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date()).reduce(
            (result, part) => {

                if (part.type !== "literal") {
                    result[part.type] = part.value;
                }

                return result;

            },
            {}
        );

    }

    function getTodayString() {

        const today = getToday();

        return `${today.year}-${today.month}-${today.day}`;

    }

    function dateToString(year, month, day) {

        return (
            year + "-" +
            String(month + 1).padStart(2, "0") + "-" +
            String(day).padStart(2, "0")
        );

    }

    function isValidDate(value) {

        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        const [year, month, day] = value.split("-").map(Number);

        const date = new Date(year, month - 1, day);

        return (
            date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day &&
            value >= getTodayString()
        );

    }

    if (!isValidDate(chosenDate)) {

        chosenDate = "";

    }

    const initialDate = chosenDate || getTodayString();

    const initialParts = initialDate.split("-").map(Number);

    let currentYear = initialParts[0];
    let currentMonth = initialParts[1] - 1;

    function formatAmount(value) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(value);

    }

    function formatDate(value) {

        if (!value) {
            return "Not Selected";
        }

        const [year, month, day] = value.split("-").map(Number);

        return new Date(year, month - 1, day)
            .toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

    }

    function formatTime(minutes) {

        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;

        const period = hours >= 12 ? "PM" : "AM";
        const displayHour = hours % 12 || 12;

        return (
            displayHour + ":" +
            String(mins).padStart(2, "0") +
            " " + period
        );

    }

    function clearPaymentSelection() {

        sessionStorage.removeItem("selectedPaymentMethod");
        sessionStorage.removeItem("paymentDetails");

    }

    function clearStoredTime() {

        sessionStorage.removeItem("selectedTime");
        sessionStorage.removeItem("selectedTimeMinutes");
        sessionStorage.removeItem("selectedTimeValue");
        sessionStorage.removeItem("selectedEndTime");

    }

    function renderCalendar() {

        calendarDays.innerHTML = "";

        const firstDay = new Date(
            currentYear,
            currentMonth,
            1
        ).getDay();

        const daysInMonth = new Date(
            currentYear,
            currentMonth + 1,
            0
        ).getDate();

        monthYear.textContent = new Date(
            currentYear,
            currentMonth,
            1
        ).toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

        const today = getTodayString();

        const todayParts = today.split("-").map(Number);

        prevMonth.disabled =
            isChecking ||
            currentYear < todayParts[0] ||
            (
                currentYear === todayParts[0] &&
                currentMonth <= todayParts[1] - 1
            );

        nextMonth.disabled = isChecking;

        for (let i = 0; i < firstDay; i++) {

            const empty = document.createElement("div");

            empty.className = "calendar-day empty";

            calendarDays.appendChild(empty);

        }

        for (let day = 1; day <= daysInMonth; day++) {

            const dateValue = dateToString(
                currentYear,
                currentMonth,
                day
            );

            const button = document.createElement("button");

            button.type = "button";
            button.className = "calendar-day";
            button.textContent = day;

            button.setAttribute(
                "aria-label",
                formatDate(dateValue)
            );

            button.disabled =
                dateValue < today || isChecking;

            if (dateValue === today) {

                button.classList.add("today");

            }

            if (dateValue === chosenDate) {

                button.classList.add("selected");

            }

            button.setAttribute(
                "aria-pressed",
                String(dateValue === chosenDate)
            );

            button.addEventListener("click", function () {

                if (isChecking) {
                    return;
                }

                if (chosenDate !== dateValue) {

                    chosenDate = dateValue;
                    chosenTime = null;

                    clearStoredTime();
                    clearPaymentSelection();

                }

                sessionStorage.setItem(
                    "selectedDate",
                    chosenDate
                );

                message.textContent = "";

                renderCalendar();

                loadSlots();

            });

            calendarDays.appendChild(button);

        }

    }

    async function fetchSlots(date, signal) {

        const params = new URLSearchParams();

        params.set("date", date);

        params.set("stylist_id", selectedStylistId);

        serviceIds.forEach(id => {

            params.append("service_ids", id);

        });

        const response = await fetch(
            "/api/slots/?" + params.toString(),
            {
                method: "GET",
                cache: "no-store",
                signal: signal,
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        const data = await response.json();

        if (
            !response.ok ||
            !data.success ||
            !Array.isArray(data.slots)
        ) {

            throw new Error(
                data.message ||
                data.error ||
                "Unable to check appointment availability."
            );

        }

        if (Number(data.total_duration) !== duration) {

            throw new Error(
                "Service duration has changed. Please return to Services and select your services again."
            );

        }

        return data;

    }

    async function loadSlots() {

        if (!chosenDate || isChecking) {
            return;
        }

        if (requestController) {

            requestController.abort();

        }

        requestController = new AbortController();

        const currentRequest = ++requestId;
        const requestedDate = chosenDate;

        const savedTimeValue = chosenTime
            ? chosenTime.value
            : sessionStorage.getItem("selectedTimeValue");

        const savedMinutes = sessionStorage.getItem(
            "selectedTimeMinutes"
        );

        isLoading = true;

        chosenTime = null;
        availableSlots = [];

        selectDateNotice.hidden = true;
        loadingSlots.hidden = false;
        slotError.hidden = true;
        noSlots.hidden = true;
        slotContent.hidden = true;

        slotMessage.textContent = "";
        continueBtn.disabled = true;

        selectedDateElement.textContent =
            formatDate(chosenDate);

        selectedTimeElement.textContent = "Not Selected";

        estimatedEndTime.textContent = "-";

        try {

            const data = await fetchSlots(
                requestedDate,
                requestController.signal
            );

            if (currentRequest !== requestId) {
                return;
            }

            availableSlots = data.slots;

            workingHours.textContent =
                "Salon Working Hours: " +
                data.opening_time +
                " – " +
                data.closing_time;

            chosenTime = availableSlots.find(slot =>

                slot.available === true &&
                (
                    savedTimeValue
                        ? slot.value === savedTimeValue
                        : savedMinutes !== null &&
                          Number(slot.minutes) === Number(savedMinutes)
                )

            ) || null;

            const availableCount = availableSlots.filter(
                slot => slot.available === true
            ).length;

            slotContent.hidden = availableSlots.length === 0;

            noSlots.hidden = availableCount !== 0;

            renderTimeSlots();

            if (availableCount > 0) {

                slotMessage.className = "success";

                slotMessage.textContent =
                    availableCount +
                    " available time slots found.";

            } else {

                slotMessage.textContent = "";

            }

            if (!chosenTime && (savedTimeValue || savedMinutes !== null)) {

                clearPaymentSelection();

            }

            isLoading = false;

            updateSummary();

        } catch (error) {

            if (
                error.name === "AbortError" ||
                currentRequest !== requestId
            ) {

                return;

            }

            availableSlots = [];
            chosenTime = null;

            slotContent.hidden = true;

            slotErrorMessage.textContent =
                error.message ||
                "Unable to load available time slots.";

            slotError.hidden = false;

            continueBtn.disabled = true;

            console.error("Slots API Error:", error);

        } finally {

            if (currentRequest === requestId) {

                isLoading = false;

                loadingSlots.hidden = true;

            }

        }

    }

    function renderTimeSlots() {

        morningSlots.innerHTML = "";
        afternoonSlots.innerHTML = "";
        eveningSlots.innerHTML = "";

        availableSlots.forEach(slot => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "time-slot";
            button.textContent = slot.time;

            button.disabled =
                slot.available !== true || isChecking;

            if (slot.available !== true) {

                button.classList.add("unavailable");
                button.title = "This time slot is unavailable";

            } else {

                button.title = "Select " + slot.time;

            }

            if (
                chosenTime &&
                chosenTime.value === slot.value &&
                slot.available === true
            ) {

                button.classList.add("selected");

            }

            button.setAttribute(
                "aria-pressed",
                String(
                    chosenTime !== null &&
                    chosenTime.value === slot.value
                )
            );

            button.addEventListener("click", function () {

                if (
                    isLoading ||
                    isChecking ||
                    slot.available !== true
                ) {

                    return;

                }

                if (
                    !chosenTime ||
                    chosenTime.value !== slot.value
                ) {

                    clearPaymentSelection();

                }

                chosenTime = slot;

                message.textContent = "";

                renderTimeSlots();

                updateSummary();

            });

            const minutes = Number(slot.minutes);

            if (minutes < 720) {

                morningSlots.appendChild(button);

            } else if (minutes < 1020) {

                afternoonSlots.appendChild(button);

            } else {

                eveningSlots.appendChild(button);

            }

        });

    }

    function updateSummary() {

        selectedServicesElement.textContent =
            selectedServices.map(
                service => service.name
            ).join(", ");

        selectedStylistElement.textContent =
            selectedStylist;

        selectedDateElement.textContent =
            formatDate(chosenDate);

        totalDuration.textContent =
            duration + " minutes";

        totalPrice.textContent =
            formatAmount(amount);

        if (chosenDate) {

            sessionStorage.setItem(
                "selectedDate",
                chosenDate
            );

        } else {

            sessionStorage.removeItem("selectedDate");

        }

        if (
            chosenDate &&
            chosenTime &&
            chosenTime.available === true
        ) {

            const endTime = formatTime(
                Number(chosenTime.minutes) + duration
            );

            selectedTimeElement.textContent =
                chosenTime.time;

            estimatedEndTime.textContent = endTime;

            sessionStorage.setItem(
                "selectedTime",
                chosenTime.time
            );

            sessionStorage.setItem(
                "selectedTimeMinutes",
                String(chosenTime.minutes)
            );

            sessionStorage.setItem(
                "selectedTimeValue",
                chosenTime.value
            );

            sessionStorage.setItem(
                "selectedEndTime",
                endTime
            );

            continueBtn.disabled =
                isLoading || isChecking;

        } else {

            selectedTimeElement.textContent =
                "Not Selected";

            estimatedEndTime.textContent = "-";

            clearStoredTime();

            continueBtn.disabled = true;

        }

    }

    prevMonth.addEventListener("click", function () {

        if (prevMonth.disabled || isChecking) {
            return;
        }

        currentMonth--;

        if (currentMonth < 0) {

            currentMonth = 11;
            currentYear--;

        }

        renderCalendar();

    });

    nextMonth.addEventListener("click", function () {

        if (isChecking) {
            return;
        }

        currentMonth++;

        if (currentMonth > 11) {

            currentMonth = 0;
            currentYear++;

        }

        renderCalendar();

    });

    retryBtn.addEventListener("click", function () {

        loadSlots();

    });

    continueBtn.addEventListener("click", async function () {

        if (
            !chosenDate ||
            !chosenTime ||
            isLoading ||
            isChecking
        ) {

            return;

        }

        isChecking = true;

        const selectedDate = chosenDate;
        const selectedValue = chosenTime.value;

        continueBtn.disabled = true;

        continueBtn.textContent =
            "Checking Availability...";

        message.textContent = "";

        renderCalendar();
        renderTimeSlots();

        let canContinue = false;

        try {

            const data = await fetchSlots(selectedDate);

            availableSlots = data.slots;

            chosenTime = availableSlots.find(slot =>

                slot.value === selectedValue &&
                slot.available === true

            ) || null;

            if (!chosenTime) {

                clearStoredTime();
                clearPaymentSelection();

                message.textContent =
                    "This time slot is no longer available. Please select another time.";

                message.style.color = "#dc2626";

                const count = availableSlots.filter(
                    slot => slot.available === true
                ).length;

                noSlots.hidden = count !== 0;

                slotMessage.className = "success";

                slotMessage.textContent = count > 0
                    ? count + " available time slots found."
                    : "";

            } else {

                canContinue = true;

                updateSummary();

                window.location.href = "/customer/";

            }

        } catch (error) {

            message.textContent =
                error.message ||
                "Unable to verify availability. Please try again.";

            message.style.color = "#dc2626";

        } finally {

            if (!canContinue) {

                isChecking = false;

                continueBtn.textContent =
                    "Continue to Customer Details →";

                renderCalendar();
                renderTimeSlots();
                updateSummary();

            }

        }

    });

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            window.location.reload();

        }

    });

    selectedServicesElement.textContent =
        selectedServices.map(
            service => service.name
        ).join(", ");

    selectedStylistElement.textContent =
        selectedStylist;

    totalDuration.textContent =
        duration + " minutes";

    totalPrice.textContent =
        formatAmount(amount);

    renderCalendar();

    if (chosenDate) {

        loadSlots();

    } else {

        updateSummary();

    }

});
