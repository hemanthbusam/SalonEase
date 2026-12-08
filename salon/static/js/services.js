document.addEventListener("DOMContentLoaded", function () {

    const serviceList = document.getElementById("serviceList");
    const loadingServices = document.getElementById("loadingServices");
    const serviceError = document.getElementById("serviceError");
    const serviceErrorMessage = document.getElementById("serviceErrorMessage");
    const retryBtn = document.getElementById("retryBtn");

    const serviceCount = document.getElementById("serviceCount");
    const totalDuration = document.getElementById("totalDuration");
    const totalPrice = document.getElementById("totalPrice");
    const continueBtn = document.getElementById("continueBtn");
    const message = document.getElementById("message");

    let availableServices = [];
    let selectedServices = [];

    function formatAmount(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(amount);

    }

    function getSavedServices() {

        try {

            const saved = JSON.parse(
                sessionStorage.getItem("selectedServices") || "[]"
            );

            return Array.isArray(saved) ? saved : [];

        } catch (error) {

            return [];

        }

    }

    function createImagePlaceholder() {

        const placeholder = document.createElement("div");

        placeholder.className = "service-image-placeholder";

        placeholder.textContent = "✂";

        placeholder.setAttribute("aria-hidden", "true");

        return placeholder;

    }

    function createServiceImage(service) {

        if (
            typeof service.image !== "string" ||
            service.image.trim() === ""
        ) {

            return createImagePlaceholder();

        }

        const image = document.createElement("img");

        image.className = "service-image";

        image.alt = service.name;

        image.loading = "lazy";

        image.decoding = "async";

        image.addEventListener("error", function () {

            image.replaceWith(
                createImagePlaceholder()
            );

        }, { once: true });

        image.src = service.image;

        return image;

    }

    async function loadServices() {

        loadingServices.hidden = false;
        serviceError.hidden = true;
        continueBtn.disabled = true;

        serviceList.innerHTML = "";
        message.textContent = "";

        try {

            const response = await fetch("/api/services/", {
                method: "GET",
                cache: "no-store",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!response.ok) {

                throw new Error("Unable to load salon services.");

            }

            const data = await response.json();

            if (!data.success || !Array.isArray(data.services)) {

                throw new Error(
                    data.message || "Unable to retrieve services."
                );

            }

            availableServices = data.services;

            const savedServices = getSavedServices();

            selectedServices = availableServices.filter(service =>

                savedServices.some(saved =>

                    saved && (
                        saved.id != null
                            ? Number(saved.id) === Number(service.id)
                            : saved.name === service.name
                    )

                )

            );

            if (availableServices.length === 0) {

                serviceErrorMessage.textContent =
                    "No services are currently available.";

                serviceError.hidden = false;

                updateSummary();

                return;

            }

            renderServices();

            updateSummary();

        } catch (error) {

            availableServices = [];
            selectedServices = [];

            serviceList.innerHTML = "";

            serviceErrorMessage.textContent =
                "Unable to load services. Please try again.";

            serviceError.hidden = false;

            serviceCount.textContent = "0";
            totalDuration.textContent = "0 minutes";
            totalPrice.textContent = "₹0";

            continueBtn.disabled = true;

            console.error("Services API Error:", error);

        } finally {

            loadingServices.hidden = true;

        }

    }

    function renderServices() {

        serviceList.innerHTML = "";

        availableServices.forEach(service => {

            const card = document.createElement("label");

            card.className = "service-item";

            const checkbox = document.createElement("input");

            checkbox.type = "checkbox";
            checkbox.value = service.id;

            checkbox.dataset.price = service.price;
            checkbox.dataset.duration = service.duration;

            checkbox.checked = selectedServices.some(
                item => item.id === service.id
            );

            if (checkbox.checked) {

                card.classList.add("selected");

            }

            card.appendChild(checkbox);

            const serviceImage = createServiceImage(service);

            card.appendChild(serviceImage);

            const serviceInfo = document.createElement("div");

            serviceInfo.className = "service-info";

            const serviceName = document.createElement("h3");

            serviceName.textContent = service.name;

            serviceInfo.appendChild(serviceName);

            if (service.description) {

                const description = document.createElement("p");

                description.textContent = service.description;

                serviceInfo.appendChild(description);

            }

            const duration = document.createElement("p");

            duration.className = "service-duration";

            duration.textContent =
                service.duration + " minutes";

            serviceInfo.appendChild(duration);

            const price = document.createElement("strong");

            price.className = "service-price";

            price.textContent = formatAmount(service.price);

            card.appendChild(serviceInfo);

            card.appendChild(price);

            checkbox.addEventListener("change", function () {

                if (checkbox.checked) {

                    if (!selectedServices.some(
                        item => item.id === service.id
                    )) {

                        selectedServices.push(service);

                    }

                    card.classList.add("selected");

                } else {

                    selectedServices = selectedServices.filter(
                        item => item.id !== service.id
                    );

                    card.classList.remove("selected");

                }

                message.textContent = "";

                updateSummary();

            });

            serviceList.appendChild(card);

        });

    }

    function updateSummary() {

        const duration = selectedServices.reduce(

            (total, service) =>
                total + Number(service.duration),

            0

        );

        const amount = selectedServices.reduce(

            (total, service) =>
                total + Number(service.price),

            0

        );

        serviceCount.textContent = selectedServices.length;

        totalDuration.textContent = duration + " minutes";

        totalPrice.textContent = formatAmount(amount);

        continueBtn.disabled = selectedServices.length === 0;

        const bookingServices = selectedServices.map(service => ({

            id: service.id,
            name: service.name,
            price: Number(service.price),
            duration: Number(service.duration)

        }));

        const previousServices = getSavedServices();

        const previousSignature = JSON.stringify(
            previousServices.map(service => ({
                id: service.id,
                name: service.name,
                price: Number(service.price),
                duration: Number(service.duration)
            })).sort((a, b) =>
                String(a.id).localeCompare(String(b.id))
            )
        );

        const currentSignature = JSON.stringify(
            [...bookingServices].sort((a, b) =>
                String(a.id).localeCompare(String(b.id))
            )
        );

        if (previousSignature !== currentSignature) {

            sessionStorage.removeItem("selectedStylist");
            sessionStorage.removeItem("selectedStylistId");
            sessionStorage.removeItem("selectedDate");
            sessionStorage.removeItem("selectedTime");
            sessionStorage.removeItem("selectedTimeMinutes");
            sessionStorage.removeItem("selectedPaymentMethod");
            sessionStorage.removeItem("paymentDetails");

        }

        sessionStorage.setItem(

            "selectedServices",

            JSON.stringify(bookingServices)

        );

        sessionStorage.setItem(

            "selectedServiceIds",

            JSON.stringify(
                bookingServices.map(service => service.id)
            )

        );

    }

    retryBtn.addEventListener("click", function () {

        loadServices();

    });

    continueBtn.addEventListener("click", function () {

        if (selectedServices.length === 0) {

            message.textContent =
                "Please select at least one service.";

            message.style.color = "#df507c";

            return;

        }

        updateSummary();

        window.location.href = "/stylists/";

    });

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            loadServices();

        }

    });

    loadServices();

});