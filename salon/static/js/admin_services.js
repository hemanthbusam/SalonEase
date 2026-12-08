document.addEventListener("DOMContentLoaded", function () {

    const addServiceBtn = document.getElementById("addServiceBtn");
    const serviceFormModal = document.getElementById("serviceFormModal");
    const serviceDetailsModal = document.getElementById("serviceDetailsModal");
    const serviceForm = document.getElementById("serviceForm");
    const serviceFormTitle = document.getElementById("serviceFormTitle");
    const serviceDetailsContent = document.getElementById("serviceDetailsContent");
    const serviceDetailsTitle = document.getElementById("serviceDetailsTitle");

    const editServiceId = document.getElementById("editServiceId");
    const serviceName = document.getElementById("serviceName");
    const serviceDescription = document.getElementById("serviceDescription");
    const servicePrice = document.getElementById("servicePrice");
    const serviceDuration = document.getElementById("serviceDuration");
    const serviceImage = document.getElementById("serviceImage");
    const serviceImagePreview = document.getElementById("serviceImagePreview");
    const serviceIsActive = document.getElementById("serviceIsActive");
    const serviceFormError = document.getElementById("serviceFormError");
    const saveServiceBtn = document.getElementById("saveServiceBtn");

    const serviceFilterForm = document.getElementById("serviceFilterForm");
    const serviceSearch = document.getElementById("serviceSearch");

    if (!serviceForm || !serviceFormModal) {
        return;
    }

    const addServiceUrl = serviceForm.dataset.addUrl || serviceForm.action;

    const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

    const ALLOWED_IMAGE_TYPES = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    let previewObjectUrl = null;
    let existingImageUrl = "";
    let isSubmitting = false;
    let isLoadingService = false;


    function notify(message, type = "success") {

        if (typeof window.showToast === "function") {

            window.showToast(message, type);

        } else {

            alert(message);

        }

    }


    function showError(message) {

        serviceFormError.textContent = message;

        serviceFormError.hidden = false;

    }


    function clearError() {

        serviceFormError.textContent = "";

        serviceFormError.hidden = true;

    }


    function releasePreviewUrl() {

        if (previewObjectUrl) {

            URL.revokeObjectURL(previewObjectUrl);

            previewObjectUrl = null;

        }

    }


    function getSafeUrl(value) {

        if (!value) {
            return "";
        }

        try {

            const url = new URL(
                value,
                window.location.origin
            );

            if (
                url.origin !== window.location.origin ||
                !["http:", "https:"].includes(url.protocol)
            ) {
                return "";
            }

            return url.href;

        } catch (error) {

            return "";

        }

    }


    function resetImagePreview() {

        releasePreviewUrl();

        serviceImagePreview.replaceChildren();

        const icon = document.createElement("i");

        icon.className = "fa-regular fa-image";

        const text = document.createElement("p");

        text.textContent = "Image preview";

        serviceImagePreview.appendChild(icon);

        serviceImagePreview.appendChild(text);

    }


    function displayImagePreview(imageUrl) {

        serviceImagePreview.replaceChildren();

        const image = document.createElement("img");

        image.src = imageUrl;

        image.alt = "Service image preview";

        image.addEventListener("error", function () {

            if (!image.isConnected) {
                return;
            }

            serviceImage.value = "";

            resetImagePreview();

        });

        serviceImagePreview.appendChild(image);

    }


    function restoreImagePreview() {

        releasePreviewUrl();

        if (existingImageUrl) {

            displayImagePreview(existingImageUrl);

        } else {

            resetImagePreview();

        }

    }


    function resetServiceForm() {

        serviceForm.reset();

        serviceForm.action = addServiceUrl;

        editServiceId.value = "";

        serviceIsActive.disabled = false;

        serviceIsActive.checked = true;

        serviceImage.value = "";

        existingImageUrl = "";

        serviceFormTitle.textContent = "Add New Service";

        saveServiceBtn.innerHTML =
            '<i class="fa-solid fa-floppy-disk"></i> Save Service';

        saveServiceBtn.disabled = false;

        clearError();

        resetImagePreview();

    }


    function openModal(modal) {

        if (!modal || modal.open) {
            return;
        }

        modal.showModal();

    }


    function closeModal(modal) {

        if (!modal || !modal.open) {
            return;
        }

        if (modal === serviceFormModal && isSubmitting) {
            return;
        }

        modal.close();

    }


    function openAddServiceForm() {

        if (isSubmitting || isLoadingService) {
            return;
        }

        resetServiceForm();

        openModal(serviceFormModal);

        serviceName.focus();

    }


    function validateImage(file) {

        if (!file) {
            return true;
        }

        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {

            showError(
                "Please select a JPG, PNG or WebP image."
            );

            return false;

        }

        if (file.size === 0) {

            showError("The selected image is empty.");

            return false;

        }

        if (file.size > MAX_IMAGE_SIZE) {

            showError("Image size cannot exceed 5 MB.");

            return false;

        }

        return true;

    }


    function validateServiceForm() {

        const name = serviceName.value.trim();

        const description = serviceDescription.value.trim();

        const priceValue = servicePrice.value.trim();

        const durationValue = serviceDuration.value.trim();

        const price = Number(priceValue);

        const duration = Number(durationValue);

        if (name.length < 2 || name.length > 150) {

            showError(
                "Service name must contain between 2 and 150 characters."
            );

            serviceName.focus();

            return false;

        }

        if (description.length > 2000) {

            showError(
                "Description cannot exceed 2000 characters."
            );

            serviceDescription.focus();

            return false;

        }

        if (
            !/^\d+(\.\d{1,2})?$/.test(priceValue) ||
            !Number.isFinite(price) ||
            price <= 0
        ) {

            showError("Please enter a valid service price.");

            servicePrice.focus();

            return false;

        }

        if (
            !/^\d+$/.test(durationValue) ||
            !Number.isInteger(duration) ||
            duration < 1 ||
            duration > 600
        ) {

            showError(
                "Duration must be between 1 and 600 minutes."
            );

            serviceDuration.focus();

            return false;

        }

        const image = serviceImage.files[0];

        if (image && !validateImage(image)) {

            return false;

        }

        return true;

    }


    function formatPrice(price) {

        const amount = Number(price);

        if (!Number.isFinite(amount)) {

            return "Not available";

        }

        return new Intl.NumberFormat("en-IN", {

            style: "currency",

            currency: "INR",

            minimumFractionDigits: 2

        }).format(amount);

    }


    function createDetailItem(label, value, fullWidth = false) {

        const item = document.createElement("div");

        item.className = "service-detail-item";

        if (fullWidth) {

            item.classList.add("full-width");

        }

        const labelElement = document.createElement("span");

        labelElement.textContent = label;

        const valueElement = document.createElement("strong");

        valueElement.textContent =
            value === null || value === undefined || value === ""
                ? "Not available"
                : String(value);

        item.appendChild(labelElement);

        item.appendChild(valueElement);

        return item;

    }


    async function fetchServiceDetails(detailsUrl) {

        const safeUrl = getSafeUrl(detailsUrl);

        if (!safeUrl) {

            throw new Error("Invalid service details URL.");

        }

        const response = await fetch(safeUrl, {

            method: "GET",

            credentials: "same-origin",

            headers: {

                "Accept": "application/json",

                "X-Requested-With": "XMLHttpRequest"

            }

        });

        if (response.redirected) {

            throw new Error(
                "Your session may have expired. Please log in again."
            );

        }

        const contentType =
            response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {

            throw new Error(
                "Unable to retrieve service details."
            );

        }

        const data = await response.json();

        if (!response.ok || !data.success || !data.service) {

            throw new Error(
                data.message || "Service details could not be loaded."
            );

        }

        return data.service;

    }


    function openServiceDetails(service) {

        serviceDetailsTitle.textContent = "Service Details";

        serviceDetailsContent.replaceChildren();

        const imageUrl = getSafeUrl(service.image);

        if (imageUrl) {

            const image = document.createElement("img");

            image.className = "service-details-image";

            image.src = imageUrl;

            image.alt = service.name;

            image.addEventListener("error", function () {

                image.remove();

            });

            serviceDetailsContent.appendChild(image);

        }

        const detailsGrid = document.createElement("div");

        detailsGrid.className = "service-details-grid";

        detailsGrid.appendChild(
            createDetailItem(
                "Service ID",
                service.id
            )
        );

        detailsGrid.appendChild(
            createDetailItem(
                "Service Name",
                service.name
            )
        );

        detailsGrid.appendChild(
            createDetailItem(
                "Price",
                formatPrice(service.price)
            )
        );

        detailsGrid.appendChild(
            createDetailItem(
                "Duration",
                `${service.duration} minutes`
            )
        );

        detailsGrid.appendChild(
            createDetailItem(
                "Status",
                service.is_active ? "Active" : "Inactive"
            )
        );

        detailsGrid.appendChild(
            createDetailItem(
                "Created On",
                service.created_at
            )
        );

        detailsGrid.appendChild(
            createDetailItem(
                "Last Updated",
                service.updated_at,
                true
            )
        );

        detailsGrid.appendChild(
            createDetailItem(
                "Description",
                service.description || "No description available.",
                true
            )
        );

        serviceDetailsContent.appendChild(detailsGrid);

        openModal(serviceDetailsModal);

    }


    function openEditServiceForm(service, updateUrl) {

        const safeUpdateUrl = getSafeUrl(updateUrl);

        if (!safeUpdateUrl) {

            notify("Invalid service update URL.", "error");

            return;

        }

        resetServiceForm();

        serviceForm.action = safeUpdateUrl;

        editServiceId.value = service.id;

        serviceName.value = service.name || "";

        serviceDescription.value = service.description || "";

        servicePrice.value = service.price;

        serviceDuration.value = service.duration;

        serviceIsActive.checked = Boolean(service.is_active);

        serviceIsActive.disabled = true;

        existingImageUrl = getSafeUrl(service.image);

        restoreImagePreview();

        serviceFormTitle.textContent = "Edit Service";

        saveServiceBtn.innerHTML =
            '<i class="fa-solid fa-floppy-disk"></i> Update Service';

        openModal(serviceFormModal);

        serviceName.focus();

    }


    if (addServiceBtn) {

        addServiceBtn.addEventListener(
            "click",
            openAddServiceForm
        );

    }


    document.querySelectorAll(".view-service-btn").forEach(
        function (button) {

            button.addEventListener("click", async function () {

                if (isLoadingService || isSubmitting) {
                    return;
                }

                isLoadingService = true;

                const originalContent = button.innerHTML;

                button.disabled = true;

                button.innerHTML =
                    '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';

                try {

                    const service = await fetchServiceDetails(
                        button.dataset.detailsUrl
                    );

                    openServiceDetails(service);

                } catch (error) {

                    notify(
                        error.message || "Unable to load service.",
                        "error"
                    );

                } finally {

                    isLoadingService = false;

                    button.disabled = false;

                    button.innerHTML = originalContent;

                }

            });

        }
    );


    document.querySelectorAll(".edit-service-btn").forEach(
        function (button) {

            button.addEventListener("click", async function () {

                if (isLoadingService || isSubmitting) {
                    return;
                }

                isLoadingService = true;

                const originalContent = button.innerHTML;

                button.disabled = true;

                button.innerHTML =
                    '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';

                try {

                    const service = await fetchServiceDetails(
                        button.dataset.detailsUrl
                    );

                    openEditServiceForm(
                        service,
                        button.dataset.updateUrl
                    );

                } catch (error) {

                    notify(
                        error.message || "Unable to load service.",
                        "error"
                    );

                } finally {

                    isLoadingService = false;

                    button.disabled = false;

                    button.innerHTML = originalContent;

                }

            });

        }
    );


    document.querySelectorAll("[data-close-modal]").forEach(
        function (button) {

            button.addEventListener("click", function () {

                const modalId = button.dataset.closeModal;

                const modal = document.getElementById(modalId);

                closeModal(modal);

            });

        }
    );


    [serviceFormModal, serviceDetailsModal].forEach(
        function (modal) {

            if (!modal) {
                return;
            }

            modal.addEventListener("click", function (event) {

                if (event.target === modal) {

                    closeModal(modal);

                }

            });

        }
    );


    serviceFormModal.addEventListener(
        "cancel",
        function (event) {

            if (isSubmitting) {

                event.preventDefault();

            }

        }
    );


    serviceFormModal.addEventListener(
        "close",
        function () {

            if (!isSubmitting) {

                resetServiceForm();

            }

        }
    );


    serviceImage.addEventListener("change", function () {

        clearError();

        releasePreviewUrl();

        const file = serviceImage.files[0];

        if (!file) {

            restoreImagePreview();

            return;

        }

        if (!validateImage(file)) {

            serviceImage.value = "";

            restoreImagePreview();

            return;

        }

        previewObjectUrl = URL.createObjectURL(file);

        displayImagePreview(previewObjectUrl);

    });


    serviceForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            if (isSubmitting) {
                return;
            }

            clearError();

            if (!validateServiceForm()) {
                return;
            }

            const isEditing = Boolean(editServiceId.value);

            const submitUrl = getSafeUrl(serviceForm.action);

            if (!submitUrl) {

                showError("Invalid service form URL.");

                return;

            }

            isSubmitting = true;

            saveServiceBtn.disabled = true;

            saveServiceBtn.innerHTML = isEditing

                ? '<i class="fa-solid fa-spinner fa-spin"></i> Updating...'

                : '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

            let serviceSaved = false;

            try {

                const formData = new FormData(serviceForm);

                formData.set(
                    "name",
                    serviceName.value.trim()
                );

                formData.set(
                    "description",
                    serviceDescription.value.trim()
                );

                const response = await fetch(submitUrl, {

                    method: "POST",

                    body: formData,

                    credentials: "same-origin",

                    headers: {

                        "Accept": "application/json",

                        "X-Requested-With": "XMLHttpRequest"

                    }

                });

                if (response.redirected) {

                    throw new Error(
                        "Your session may have expired. Please log in again."
                    );

                }

                const contentType =
                    response.headers.get("content-type") || "";

                if (!contentType.includes("application/json")) {

                    throw new Error(
                        "Unable to save service. Refresh the page and try again."
                    );

                }

                const data = await response.json();

                if (!response.ok || !data.success) {

                    throw new Error(
                        data.message || "Unable to save service."
                    );

                }

                serviceSaved = true;

                notify(

                    data.message ||

                    (
                        isEditing

                            ? "Service updated successfully."

                            : "Service added successfully."
                    ),

                    "success"

                );

                setTimeout(function () {

                    window.location.href =
                        window.location.pathname;

                }, 1000);

            } catch (error) {

                showError(

                    error.message ||

                    "Something went wrong. Please try again."

                );

            } finally {

                if (!serviceSaved) {

                    isSubmitting = false;

                    saveServiceBtn.disabled = false;

                    saveServiceBtn.innerHTML = isEditing

                        ? '<i class="fa-solid fa-floppy-disk"></i> Update Service'

                        : '<i class="fa-solid fa-floppy-disk"></i> Save Service';

                }

            }

        }
    );


    [
        serviceName,
        serviceDescription,
        servicePrice,
        serviceDuration
    ].forEach(function (field) {

        field.addEventListener("input", clearError);

    });


    if (serviceFilterForm && serviceSearch) {

        serviceFilterForm.addEventListener(
            "submit",
            function () {

                serviceSearch.value =
                    serviceSearch.value.trim();

            }
        );

    }


    window.addEventListener("pagehide", function () {

        releasePreviewUrl();

    });


    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            window.location.reload();

        }

    });


    window.adminServiceUI = {

        openAddServiceForm,

        openEditServiceForm,

        openServiceDetails,

        validateServiceForm,

        showError,

        clearError,

        closeModal

    };

});