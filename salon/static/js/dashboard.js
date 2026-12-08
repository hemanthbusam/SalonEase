
document.addEventListener("DOMContentLoaded", function () {

    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    const sidebarClose = document.getElementById("sidebarClose");
    const sidebarOverlay = document.getElementById("sidebarOverlay");

    const currentDate = document.getElementById("currentDate");

    const notificationBtn = document.getElementById("notificationBtn");
    const notificationDropdown = document.getElementById("notificationDropdown");

    const profileBtn = document.getElementById("profileBtn");
    const profileDropdown = document.getElementById("profileDropdown");

    const toastContainer = document.getElementById("toastContainer");

    const mobileScreen = window.matchMedia("(max-width: 992px)");

    let sidebarOpened = false;


    // Current date

    function displayCurrentDate() {

        if (!currentDate) return;

        const today = new Date();

        const options = {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata"
        };

        currentDate.textContent = today.toLocaleDateString(
            "en-IN",
            options
        );
    }

    displayCurrentDate();

    setInterval(displayCurrentDate, 60000);


    // Mobile sidebar

    function openSidebar() {

        if (!sidebar || !mobileScreen.matches) return;

        closeDropdowns();

        sidebarOpened = true;

        sidebar.inert = false;

        sidebar.classList.add("open");

        document.body.classList.add("sidebar-open");

        if (sidebarOverlay) {
            sidebarOverlay.hidden = false;
        }

        if (menuToggle) {
            menuToggle.setAttribute("aria-expanded", "true");
        }

        if (sidebarClose) {
            sidebarClose.focus();
        }
    }


    function closeSidebar(restoreFocus = true) {

        if (!sidebar) return;

        sidebarOpened = false;

        sidebar.classList.remove("open");

        document.body.classList.remove("sidebar-open");

        if (sidebarOverlay) {
            sidebarOverlay.hidden = true;
        }

        if (menuToggle) {

            menuToggle.setAttribute("aria-expanded", "false");

            if (restoreFocus && mobileScreen.matches) {
                menuToggle.focus();
            }
        }

        sidebar.inert = mobileScreen.matches;
    }


    function toggleSidebar() {

        if (sidebarOpened) {
            closeSidebar();
        } else {
            openSidebar();
        }
    }


    if (menuToggle) {
        menuToggle.addEventListener("click", toggleSidebar);
    }

    if (sidebarClose) {
        sidebarClose.addEventListener("click", function () {
            closeSidebar();
        });
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener("click", function () {
            closeSidebar();
        });
    }


    function handleScreenChange() {

        closeSidebar(false);

        closeDropdowns();
    }

    mobileScreen.addEventListener("change", handleScreenChange);

    handleScreenChange();


    // Dropdown functionality

    function closeNotificationDropdown() {

        if (notificationDropdown) {
            notificationDropdown.hidden = true;
        }

        if (notificationBtn) {
            notificationBtn.setAttribute("aria-expanded", "false");
        }
    }


    function closeProfileDropdown() {

        if (profileDropdown) {
            profileDropdown.hidden = true;
        }

        if (profileBtn) {
            profileBtn.setAttribute("aria-expanded", "false");
        }
    }


    function closeDropdowns() {

        closeNotificationDropdown();

        closeProfileDropdown();
    }


    if (notificationBtn && notificationDropdown) {

        notificationBtn.addEventListener("click", function () {

            const shouldOpen = notificationDropdown.hidden;

            closeDropdowns();

            notificationDropdown.hidden = !shouldOpen;

            notificationBtn.setAttribute(
                "aria-expanded",
                String(shouldOpen)
            );
        });
    }


    if (profileBtn && profileDropdown) {

        profileBtn.addEventListener("click", function () {

            const shouldOpen = profileDropdown.hidden;

            closeDropdowns();

            profileDropdown.hidden = !shouldOpen;

            profileBtn.setAttribute(
                "aria-expanded",
                String(shouldOpen)
            );
        });
    }


    // Close dropdown when clicking outside

    document.addEventListener("click", function (event) {

        if (!event.target.closest(".notification-wrapper")) {
            closeNotificationDropdown();
        }

        if (!event.target.closest(".profile-wrapper")) {
            closeProfileDropdown();
        }
    });


    // Keyboard accessibility

    document.addEventListener("keydown", function (event) {

        if (event.key !== "Escape") return;

        if (profileDropdown && !profileDropdown.hidden) {

            closeProfileDropdown();

            profileBtn?.focus();

            return;
        }

        if (notificationDropdown && !notificationDropdown.hidden) {

            closeNotificationDropdown();

            notificationBtn?.focus();

            return;
        }

        if (sidebarOpened) {
            closeSidebar();
        }
    });


    // Toast notifications

    function showToast(message, type = "info", duration = 3500) {

        if (!toastContainer) return;

        const allowedTypes = [
            "success",
            "error",
            "warning",
            "info"
        ];

        if (!allowedTypes.includes(type)) {
            type = "info";
        }

        const icons = {
            success: "fa-circle-check",
            error: "fa-circle-xmark",
            warning: "fa-triangle-exclamation",
            info: "fa-circle-info"
        };

        const colors = {
            success: "#15803d",
            error: "#dc2626",
            warning: "#d97706",
            info: "#2563eb"
        };

        const toast = document.createElement("div");

        toast.className = `toast ${type}`;

        const icon = document.createElement("i");

        icon.className = `fa-solid ${icons[type]}`;

        icon.style.color = colors[type];

        icon.setAttribute("aria-hidden", "true");

        const messageElement = document.createElement("span");

        messageElement.className = "toast-message";

        messageElement.textContent = message;

        const closeButton = document.createElement("button");

        closeButton.type = "button";

        closeButton.className = "toast-close";

        closeButton.setAttribute(
            "aria-label",
            "Dismiss notification"
        );

        closeButton.textContent = "×";

        toast.appendChild(icon);

        toast.appendChild(messageElement);

        toast.appendChild(closeButton);

        toastContainer.appendChild(toast);

        const timer = setTimeout(function () {
            toast.remove();
        }, duration);

        closeButton.addEventListener("click", function () {

            clearTimeout(timer);

            toast.remove();
        });
    }


    window.showToast = showToast;


    // Coming soon modules

    document.querySelectorAll(".coming-soon").forEach(function (link) {

        link.addEventListener("click", function (event) {

            event.preventDefault();

            const moduleName = link.dataset.module || "This module";

            showToast(
                `${moduleName} module is coming soon.`,
                "info"
            );

            closeDropdowns();

            if (mobileScreen.matches && sidebarOpened) {
                closeSidebar();
            }
        });
    });


    // Sidebar navigation

    document.querySelectorAll(".sidebar-nav .nav-link").forEach(function (link) {

        link.addEventListener("click", function () {

            if (link.classList.contains("coming-soon")) return;

            if (mobileScreen.matches && sidebarOpened) {
                closeSidebar(false);
            }
        });
    });


    // Dismiss Django messages

    document.querySelectorAll(".dashboard-message").forEach(function (message) {

        const closeButton = message.querySelector(".message-close");

        if (closeButton) {

            closeButton.addEventListener("click", function () {

                message.remove();
            });
        }
    });


    // Logout confirmation

    document.querySelectorAll("form").forEach(function (form) {

        const formUrl = new URL(
            form.action,
            window.location.href
        );

        if (
            formUrl.origin !== window.location.origin ||
            !formUrl.pathname.endsWith("/dashboard/logout/")
        ) {
            return;
        }

        form.addEventListener("submit", function (event) {

            const confirmed = window.confirm(
                "Are you sure you want to logout from SalonEase Admin?"
            );

            if (!confirmed) {

                event.preventDefault();

                return;
            }

            const submitButton = form.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {

                submitButton.disabled = true;

                submitButton.textContent = "Logging out...";
            }
        });
    });


    // Reset interface when restoring browser page

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {

            window.location.reload();
        }
    });

});
