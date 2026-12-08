document.addEventListener("DOMContentLoaded", function () {

    const customerForm = document.getElementById("customerForm");

    const fullName = document.getElementById("fullName");
    const email = document.getElementById("email");
    const phone = document.getElementById("phone");
    const suggestions = document.getElementById("suggestions");

    const nameError = document.getElementById("nameError");
    const emailError = document.getElementById("emailError");
    const phoneError = document.getElementById("phoneError");

    const characterCount = document.getElementById("characterCount");

    const selectedServicesElement =
        document.getElementById("selectedServices");

    const selectedStylistElement =
        document.getElementById("selectedStylist");

    const selectedDateElement =
        document.getElementById("selectedDate");

    const selectedTimeElement =
        document.getElementById("selectedTime");

    const estimatedEndTime =
        document.getElementById("estimatedEndTime");

    const totalDuration =
        document.getElementById("totalDuration");

    const totalPrice =
        document.getElementById("totalPrice");

    const continueBtn =
        document.getElementById("continueBtn");

    const message =
        document.getElementById("message");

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

    const selectedStylist =
        sessionStorage.getItem("selectedStylist");

    const selectedStylistId =
        sessionStorage.getItem("selectedStylistId");

    const selectedDate =
        sessionStorage.getItem("selectedDate");

    const selectedTime =
        sessionStorage.getItem("selectedTime");

    const storedMinutes =
        sessionStorage.getItem("selectedTimeMinutes");

    const selectedTimeMinutes = Number(storedMinutes);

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
        storedMinutes === null ||
        !Number.isInteger(selectedTimeMinutes) ||
        selectedTimeMinutes < 600 ||
        selectedTimeMinutes >= 1200 ||
        selectedTimeMinutes % 30 !== 0
    ) {

        window.location.replace("/slots/");
        return;

    }

    const selectedTimeValue =
        String(Math.floor(selectedTimeMinutes / 60))
            .padStart(2, "0") +
        ":" +
        String(selectedTimeMinutes % 60)
            .padStart(2, "0");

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

    if (
        !Number.isFinite(duration) ||
        duration <= 0 ||
        !Number.isFinite(amount) ||
        amount < 0
    ) {

        window.location.replace("/services/");
        return;

    }

    let isChecking = false;
    let slotInvalid = false;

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

    function formatTime(minutes) {

        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;

        return (
            (hours % 12 || 12) +
            ":" +
            String(mins).padStart(2, "0") +
            " " +
            (hours >= 12 ? "PM" : "AM")
        );

    }

    function displayBookingSummary() {

        selectedServicesElement.textContent =
            selectedServices.map(
                service => service.name
            ).join(", ");

        selectedStylistElement.textContent =
            selectedStylist;

        selectedDateElement.textContent =
            formatDate(selectedDate);

        selectedTimeElement.textContent =
            formatTime(selectedTimeMinutes);

        estimatedEndTime.textContent =
            formatTime(selectedTimeMinutes + duration);

        totalDuration.textContent =
            duration + " minutes";

        totalPrice.textContent =
            formatAmount(amount);

    }

    function setValidation(input, errorElement, errorText) {

        input.classList.remove("valid", "invalid");

        if (errorText) {

            input.classList.add("invalid");

            input.setAttribute("aria-invalid", "true");

            errorElement.textContent = errorText;

            return false;

        }

        input.classList.add("valid");

        input.setAttribute("aria-invalid", "false");

        errorElement.textContent = "";

        return true;

    }

    function getNameError() {

        const value = fullName.value.trim();

        if (!value) {

            return "Full name is required.";

        }

        if (
            value.length < 2 ||
            value.length > 100 ||
            !/\p{L}/u.test(value)
        ) {

            return "Please enter a valid full name.";

        }

        return "";

    }

    function getEmailError() {

        const value = email.value.trim();

        if (!value) {

            return "Email address is required.";

        }

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            !emailPattern.test(value) ||
            !email.validity.valid ||
            value.length > 254
        ) {

            return "Please enter a valid email address.";

        }

        return "";

    }

    function getPhoneError() {

        const value = phone.value.trim();

        if (!value) {

            return "Mobile number is required.";

        }

        if (!/^[6-9][0-9]{9}$/.test(value)) {

            return "Please enter a valid 10-digit Indian mobile number.";

        }

        return "";

    }

    function validateName() {

        return setValidation(
            fullName,
            nameError,
            getNameError()
        );

    }

    function validateEmail() {

        return setValidation(
            email,
            emailError,
            getEmailError()
        );

    }

    function validatePhone() {

        return setValidation(
            phone,
            phoneError,
            getPhoneError()
        );

    }

    function isFormValid() {

        return (
            !getNameError() &&
            !getEmailError() &&
            !getPhoneError() &&
            suggestions.value.length <= 1000
        );

    }

    function updateContinueButton() {

        continueBtn.disabled =
            !isFormValid() ||
            isChecking ||
            slotInvalid;

    }

    function updateCharacterCount() {

        const count = suggestions.value.length;

        characterCount.textContent = count;

        characterCount.style.removeProperty("color");

        characterCount.classList.remove(
            "warning",
            "limit"
        );

        if (count >= 1000) {

            characterCount.classList.add("limit");

        } else if (count >= 900) {

            characterCount.classList.add("warning");

        }

    }

    function saveCustomerDetails() {

        const customerDetails = {

            fullName: fullName.value.trim(),

            email: email.value.trim(),

            phone: phone.value.trim(),

            countryCode: "+91",

            suggestions: suggestions.value.trim()

        };

        sessionStorage.setItem(
            "customerDetails",
            JSON.stringify(customerDetails)
        );

    }

    function restoreCustomerDetails() {

        try {

            const customerDetails = JSON.parse(
                sessionStorage.getItem("customerDetails") || "null"
            );

            if (!customerDetails) {

                return;

            }

            fullName.value =
                String(customerDetails.fullName || "")
                    .slice(0, 100);

            email.value =
                String(customerDetails.email || "")
                    .slice(0, 254);

            phone.value =
                String(customerDetails.phone || "")
                    .replace(/\D/g, "")
                    .slice(0, 10);

            suggestions.value =
                String(customerDetails.suggestions || "")
                    .slice(0, 1000);

            if (fullName.value) {

                validateName();

            }

            if (email.value) {

                validateEmail();

            }

            if (phone.value) {

                validatePhone();

            }

        } catch (error) {

            sessionStorage.removeItem("customerDetails");

        }

    }

    function clearPaymentSelection() {

        sessionStorage.removeItem("selectedPaymentMethod");

        sessionStorage.removeItem("paymentDetails");

    }

    function clearSlotSelection() {

        sessionStorage.removeItem("selectedTime");

        sessionStorage.removeItem("selectedTimeMinutes");

        sessionStorage.removeItem("selectedTimeValue");

        sessionStorage.removeItem("selectedEndTime");

        clearPaymentSelection();

    }

    async function verifyAppointmentAvailability() {

        const params = new URLSearchParams();

        params.set("date", selectedDate);

        params.set("stylist_id", selectedStylistId);

        serviceIds.forEach(id => {

            params.append("service_ids", id);

        });

        const response = await fetch(
            "/api/slots/?" + params.toString(),
            {
                method: "GET",
                cache: "no-store",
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
                "Unable to verify appointment availability."
            );

        }

        if (Number(data.total_duration) !== duration) {

            slotInvalid = true;

            clearSlotSelection();

            throw new Error(
                "Service duration has changed. Please return to Services and select your services again."
            );

        }

        const selectedSlot = data.slots.find(slot =>

            slot.value === selectedTimeValue &&
            Number(slot.minutes) === selectedTimeMinutes &&
            slot.available === true

        );

        if (!selectedSlot) {

            slotInvalid = true;

            clearSlotSelection();

            throw new Error(
                "Your selected time slot is no longer available. Please go back and select another time."
            );

        }

        sessionStorage.setItem(
            "selectedTime",
            selectedSlot.time
        );

        sessionStorage.setItem(
            "selectedTimeValue",
            selectedSlot.value
        );

        sessionStorage.setItem(
            "selectedEndTime",
            formatTime(selectedTimeMinutes + duration)
        );

        return true;

    }

    fullName.addEventListener("input", function () {

        validateName();

        saveCustomerDetails();

        updateContinueButton();

    });

    fullName.addEventListener("blur", validateName);

    email.addEventListener("input", function () {

        validateEmail();

        saveCustomerDetails();

        updateContinueButton();

    });

    email.addEventListener("blur", validateEmail);

    phone.addEventListener("input", function () {

        phone.value = phone.value
            .replace(/\D/g, "")
            .slice(0, 10);

        validatePhone();

        saveCustomerDetails();

        updateContinueButton();

    });

    phone.addEventListener("blur", validatePhone);

    suggestions.addEventListener("input", function () {

        suggestions.value =
            suggestions.value.slice(0, 1000);

        updateCharacterCount();

        saveCustomerDetails();

        updateContinueButton();

    });

    customerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (isChecking || slotInvalid) {

            return;

        }

        const validName = validateName();

        const validEmail = validateEmail();

        const validPhone = validatePhone();

        if (
            !validName ||
            !validEmail ||
            !validPhone ||
            suggestions.value.length > 1000
        ) {

            message.className = "error";

            message.textContent =
                "Please enter valid customer information.";

            updateContinueButton();

            if (!validName) {

                fullName.focus();

            } else if (!validEmail) {

                email.focus();

            } else if (!validPhone) {

                phone.focus();

            }

            return;

        }

        saveCustomerDetails();

        isChecking = true;

        updateContinueButton();

        continueBtn.textContent =
            "Verifying Appointment...";

        message.textContent = "";

        const fields = [
            fullName,
            email,
            phone,
            suggestions
        ];

        fields.forEach(field => {

            field.disabled = true;

        });

        let canContinue = false;

        try {

            await verifyAppointmentAvailability();

            saveCustomerDetails();

            clearPaymentSelection();

            canContinue = true;

            message.className = "success";

            message.textContent =
                "Customer details verified successfully.";

            continueBtn.textContent =
                "Redirecting to Payment...";

            window.location.href = "/payment/";

        } catch (error) {

            message.className = "error";

            message.textContent =
                error.message ||
                "Something went wrong. Please try again.";

            console.error(
                "Appointment verification error:",
                error
            );

        } finally {

            if (!canContinue) {

                isChecking = false;

                fields.forEach(field => {

                    field.disabled = false;

                });

                continueBtn.textContent =
                    "Continue to Payment →";

                updateContinueButton();

            }

        }

    });

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            window.location.reload();

        }

    });

    displayBookingSummary();

    restoreCustomerDetails();

    updateCharacterCount();

    updateContinueButton();

});