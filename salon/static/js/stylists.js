document.addEventListener("DOMContentLoaded", function () {

    const stylistList = document.getElementById("stylistList");
    const loadingStylists = document.getElementById("loadingStylists");
    const stylistError = document.getElementById("stylistError");
    const stylistErrorMessage = document.getElementById("stylistErrorMessage");
    const noStylists = document.getElementById("noStylists");
    const retryBtn = document.getElementById("retryBtn");

    const selectedServicesElement = document.getElementById("selectedServices");
    const selectedStylistElement = document.getElementById("selectedStylist");
    const totalDuration = document.getElementById("totalDuration");
    const totalPrice = document.getElementById("totalPrice");
    const continueBtn = document.getElementById("continueBtn");
    const message = document.getElementById("message");

    let selectedServices = [];
    let availableStylists = [];
    let selectedStylist = null;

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

    function formatAmount(value) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(value);

    }

    selectedServicesElement.textContent = selectedServices
        .map(service => service.name)
        .join(", ");

    totalDuration.textContent = duration + " minutes";

    totalPrice.textContent = formatAmount(amount);

    function clearSlotSelection() {

        sessionStorage.removeItem("selectedDate");
        sessionStorage.removeItem("selectedTime");
        sessionStorage.removeItem("selectedTimeMinutes");
        sessionStorage.removeItem("selectedPaymentMethod");
        sessionStorage.removeItem("paymentDetails");

    }

    async function loadStylists() {

        loadingStylists.hidden = false;
        stylistError.hidden = true;
        noStylists.hidden = true;

        stylistList.innerHTML = "";
        message.textContent = "";

        continueBtn.disabled = true;

        selectedStylist = null;

        selectedStylistElement.textContent = "Not Selected";

        try {

            const params = new URLSearchParams();

            serviceIds.forEach(id => {

                params.append("service_ids", id);

            });

            const response = await fetch(
                "/api/stylists/?" + params.toString(),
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
                !Array.isArray(data.stylists)
            ) {

                throw new Error(
                    data.message || "Unable to load stylists."
                );

            }

            availableStylists = data.stylists;

            if (availableStylists.length === 0) {

                noStylists.hidden = false;

                updateSummary();

                return;

            }

            availableStylists.push({

                id: "any",
                name: "Any Available Stylist",
                specialization:
                    "Automatically assign a suitable stylist based on your selected time.",
                experience: 0,
                rating: 0,
                image: "",
                services: [],
                is_available: true

            });

            const savedStylistId = sessionStorage.getItem(
                "selectedStylistId"
            );

            selectedStylist = availableStylists.find(
                stylist =>
                    String(stylist.id) === savedStylistId
            ) || null;

            renderStylists();

            updateSummary();

        } catch (error) {

            availableStylists = [];

            selectedStylist = null;

            stylistList.innerHTML = "";

            stylistErrorMessage.textContent =
                error.message || "Unable to load stylists. Please try again.";

            stylistError.hidden = false;

            continueBtn.disabled = true;

            console.error("Stylist API Error:", error);

        } finally {

            loadingStylists.hidden = true;

        }

    }

    function createPlaceholder(stylist) {

        const placeholder = document.createElement("div");

        placeholder.className = "stylist-placeholder";

        placeholder.setAttribute("aria-hidden", "true");

        if (stylist.id === "any") {

            placeholder.textContent = "👥";

            placeholder.classList.add("any-stylist-placeholder");

        } else {

            const stylistName =
                typeof stylist.name === "string"
                    ? stylist.name.trim()
                    : "";

            const initials = stylistName
                .split(/\s+/)
                .filter(Boolean)
                .map(name => name.charAt(0))
                .slice(0, 2)
                .join("")
                .toUpperCase();

            placeholder.textContent = initials || "👤";

        }

        return placeholder;

    }

    function createStylistImage(stylist) {

        if (
            stylist.id === "any" ||
            typeof stylist.image !== "string" ||
            !stylist.image.trim()
        ) {

            return createPlaceholder(stylist);

        }

        let imageUrl;

        try {

            imageUrl = new URL(
                stylist.image.trim(),
                window.location.origin
            );

            if (
                imageUrl.protocol !== "http:" &&
                imageUrl.protocol !== "https:"
            ) {

                return createPlaceholder(stylist);

            }

        } catch (error) {

            return createPlaceholder(stylist);

        }

        const image = document.createElement("img");

        image.className = "stylist-photo";

        image.alt = "";

        image.loading = "lazy";

        image.decoding = "async";

        image.addEventListener(
            "error",
            function () {

                image.replaceWith(
                    createPlaceholder(stylist)
                );

            },
            { once: true }
        );

        image.src = imageUrl.href;

        return image;

    }

    function renderStylists() {

        stylistList.innerHTML = "";

        availableStylists.forEach(stylist => {

            const card = document.createElement("label");

            card.className = "stylist-card";

            if (stylist.id === "any") {

                card.classList.add("any-stylist-card");

            }

            const radio = document.createElement("input");

            radio.type = "radio";
            radio.name = "stylist";
            radio.value = String(stylist.id);

            radio.setAttribute(
                "aria-label",
                stylist.name
            );

            radio.checked =
                selectedStylist !== null &&
                String(selectedStylist.id) === String(stylist.id);

            if (radio.checked) {

                card.classList.add("selected");

            }

            card.appendChild(radio);

            card.appendChild(
                createStylistImage(stylist)
            );

            const info = document.createElement("div");

            info.className = "stylist-info";

            const name = document.createElement("h3");

            name.textContent = stylist.name;

            info.appendChild(name);

            const specialization = document.createElement("p");

            specialization.className = "stylist-specialization";

            specialization.textContent = stylist.specialization;

            info.appendChild(specialization);

            if (stylist.id !== "any") {

                const experience = document.createElement("p");

                experience.className = "stylist-experience";

                experience.textContent =
                    stylist.experience + " years experience";

                info.appendChild(experience);

                const rating = document.createElement("p");

                rating.className = "stylist-rating";

                rating.textContent =
                    "★ " + Number(stylist.rating).toFixed(1) + " / 5";

                info.appendChild(rating);

                const availability = document.createElement("span");

                availability.className = "stylist-availability";

                availability.textContent = "Eligible Stylist";

                info.appendChild(availability);

                if (
                    Array.isArray(stylist.services) &&
                    stylist.services.length > 0
                ) {

                    const serviceTags = document.createElement("div");

                    serviceTags.className = "stylist-services";

                    stylist.services.forEach(service => {

                        const tag = document.createElement("span");

                        tag.className = "stylist-service-tag";

                        tag.textContent = service.name;

                        serviceTags.appendChild(tag);

                    });

                    info.appendChild(serviceTags);

                }

            }

            card.appendChild(info);

            radio.addEventListener("change", function () {

                if (!radio.checked) {

                    return;

                }

                selectedStylist = stylist;

                document.querySelectorAll(".stylist-card")
                    .forEach(item => {

                        item.classList.remove("selected");

                    });

                card.classList.add("selected");

                message.textContent = "";

                updateSummary();

            });

            stylistList.appendChild(card);

        });

    }

    function updateSummary() {

        const previousStylistId = sessionStorage.getItem(
            "selectedStylistId"
        );

        if (!selectedStylist) {

            selectedStylistElement.textContent = "Not Selected";

            continueBtn.disabled = true;

            sessionStorage.removeItem("selectedStylist");

            sessionStorage.removeItem("selectedStylistId");

            clearSlotSelection();

            return;

        }

        const currentStylistId = String(selectedStylist.id);

        if (previousStylistId !== currentStylistId) {

            clearSlotSelection();

        }

        selectedStylistElement.textContent =
            selectedStylist.name;

        sessionStorage.setItem(
            "selectedStylist",
            selectedStylist.name
        );

        sessionStorage.setItem(
            "selectedStylistId",
            currentStylistId
        );

        continueBtn.disabled = false;

    }

    retryBtn.addEventListener("click", function () {

        loadStylists();

    });

    continueBtn.addEventListener("click", function () {

        if (!selectedStylist) {

            message.textContent =
                "Please select a stylist to continue.";

            message.style.color = "#df507c";

            return;

        }

        updateSummary();

        window.location.href = "/slots/";

    });

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            window.location.reload();

        }

    });

    loadStylists();

});