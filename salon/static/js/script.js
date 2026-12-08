document.addEventListener("DOMContentLoaded", function () {

    const menuToggle = document.getElementById("menuToggle");
    const mainNav = document.getElementById("mainNav");
    const header = document.querySelector(".header");
    const backToTop = document.getElementById("backToTop");

    const navLinks = document.querySelectorAll("#mainNav a");
    const serviceCards = document.querySelectorAll(".service-card");
    const galleryImages = document.querySelectorAll(".gallery-container img");

    const mobileScreen = window.matchMedia("(max-width: 1024px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function getScrollBehavior() {
        return reducedMotion.matches ? "auto" : "smooth";
    }

    function openMenu() {

        if (!mainNav || !menuToggle) {
            return;
        }

        mainNav.classList.add("active");

        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Close navigation");
        menuToggle.textContent = "✕";

    }

    function closeMenu() {

        if (!mainNav || !menuToggle) {
            return;
        }

        mainNav.classList.remove("active");
        mainNav.classList.remove("open");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
        menuToggle.textContent = "☰";

    }

    if (menuToggle && mainNav) {

        menuToggle.addEventListener("click", function () {

            const isOpen =
                menuToggle.getAttribute("aria-expanded") === "true";

            if (isOpen) {
                closeMenu();
            } else {
                openMenu();
            }

        });

    }

    navLinks.forEach(link => {

        link.addEventListener("click", function () {

            navLinks.forEach(item => {
                item.classList.remove("active");
            });

            this.classList.add("active");

            if (mobileScreen.matches) {
                closeMenu();
            }

        });

    });

    document.addEventListener("click", function (event) {

        if (
            header &&
            mainNav &&
            mainNav.classList.contains("active") &&
            !header.contains(event.target)
        ) {
            closeMenu();
        }

    });

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            mainNav &&
            mainNav.classList.contains("active")
        ) {

            closeMenu();

            if (menuToggle) {
                menuToggle.focus();
            }

        }

    });

    mobileScreen.addEventListener("change", function () {
        closeMenu();
    });

    document.querySelectorAll('a[href^="#"]').forEach(link => {

        link.addEventListener("click", function (event) {

            const href = this.getAttribute("href");

            if (!href || href === "#") {
                return;
            }

            const target = document.getElementById(
                href.substring(1)
            );

            if (!target) {
                return;
            }

            event.preventDefault();

            closeMenu();

            target.scrollIntoView({
                behavior: getScrollBehavior(),
                block: "start"
            });

            if (window.location.hash !== href) {
                window.history.pushState(null, "", href);
            }

        });

    });

    const navigationSections = Array.from(navLinks)
        .map(link => {

            const href = link.getAttribute("href");

            if (!href || !href.startsWith("#")) {
                return null;
            }

            const section = document.getElementById(
                href.substring(1)
            );

            return section ? { link, section } : null;

        })
        .filter(Boolean);

    const homeLink = Array.from(navLinks).find(link => {

        const href = link.getAttribute("href");

        return href === "/";

    });

    function updateActiveNavigation() {

        const headerHeight = header ? header.offsetHeight : 80;
        const scrollPosition = window.scrollY + headerHeight + 80;

        let activeLink = homeLink || null;

        const sortedSections = [...navigationSections].sort(
            (first, second) => {

                return first.section.getBoundingClientRect().top -
                       second.section.getBoundingClientRect().top;

            }
        );

        sortedSections.forEach(item => {

            const sectionTop =
                item.section.getBoundingClientRect().top +
                window.scrollY;

            if (scrollPosition >= sectionTop) {
                activeLink = item.link;
            }

        });

        const pageBottom =
            window.scrollY + window.innerHeight >=
            document.documentElement.scrollHeight - 5;

        if (pageBottom) {

            const contactLink = Array.from(navLinks).find(link => {

                return link.getAttribute("href") === "#contact";

            });

            if (contactLink) {
                activeLink = contactLink;
            }

        }

        navLinks.forEach(link => {

            link.classList.toggle("active", link === activeLink);

            if (link === activeLink) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }

        });

    }

    serviceCards.forEach(card => {

        card.addEventListener("click", function (event) {

            if (event.target.closest("a, button")) {
                return;
            }

            serviceCards.forEach(item => {
                item.style.outline = "";
            });

            this.style.outline = "2px solid #df507c";
            this.style.outlineOffset = "3px";

        });

    });

    function openGalleryPreview(image) {

        if (document.getElementById("galleryPreview")) {
            return;
        }

        const popup = document.createElement("dialog");

        popup.id = "galleryPreview";
        popup.setAttribute("aria-label", "Gallery image preview");

        popup.style.cssText = `
            position: fixed;
            margin: auto;
            padding: 15px;
            border: 1px solid #f3c5d5;
            border-radius: 16px;
            background: #ffffff;
            max-width: 92vw;
            max-height: 90vh;
            overflow: auto;
            text-align: center;
            box-shadow: 0 15px 50px rgba(0, 0, 0, 0.25);
        `;

        const preview = document.createElement("img");

        preview.src = image.currentSrc || image.src;
        preview.alt = image.alt || "SalonEase gallery image";

        preview.style.cssText = `
            display: block;
            max-width: 85vw;
            max-height: 70vh;
            object-fit: contain;
            border-radius: 12px;
            margin: 0 auto;
        `;

        const caption = document.createElement("p");

        caption.textContent = image.alt || "SalonEase Gallery";

        caption.style.cssText = `
            margin: 12px 0;
            color: #555;
            font-size: 14px;
            font-weight: 600;
        `;

        const closeButton = document.createElement("button");

        closeButton.type = "button";
        closeButton.textContent = "Close";
        closeButton.className = "btn";

        closeButton.addEventListener("click", function () {
            popup.close();
        });

        popup.addEventListener("click", function (event) {

            if (event.target !== popup) {
                return;
            }

            const bounds = popup.getBoundingClientRect();

            const outside =
                event.clientX < bounds.left ||
                event.clientX > bounds.right ||
                event.clientY < bounds.top ||
                event.clientY > bounds.bottom;

            if (outside) {
                popup.close();
            }

        });

        const previousOverflow = document.body.style.overflow;

        popup.addEventListener("close", function () {

            document.body.style.overflow = previousOverflow;

            popup.remove();

            image.focus({
                preventScroll: true
            });

        });

        popup.appendChild(preview);
        popup.appendChild(caption);
        popup.appendChild(closeButton);

        document.body.appendChild(popup);

        if (typeof popup.showModal === "function") {

            popup.showModal();

            document.body.style.overflow = "hidden";

            closeButton.focus();

        } else {

            popup.remove();

            window.open(
                image.currentSrc || image.src,
                "_blank",
                "noopener,noreferrer"
            );

        }

    }

    galleryImages.forEach(image => {

        image.style.cursor = "pointer";

        image.setAttribute("tabindex", "0");
        image.setAttribute("role", "button");

        image.setAttribute(
            "aria-label",
            "View " + (image.alt || "gallery image")
        );

        image.addEventListener("click", function () {

            openGalleryPreview(this);

        });

        image.addEventListener("keydown", function (event) {

            if (event.key === "Enter" || event.key === " ") {

                event.preventDefault();

                openGalleryPreview(this);

            }

        });

    });

    function updateBackToTop() {

        if (!backToTop) {
            return;
        }

        backToTop.hidden = window.scrollY <= 300;

    }

    if (backToTop) {

        backToTop.addEventListener("click", function () {

            window.scrollTo({
                top: 0,
                behavior: getScrollBehavior()
            });

        });

    }

    let scrollScheduled = false;

    window.addEventListener("scroll", function () {

        if (scrollScheduled) {
            return;
        }

        scrollScheduled = true;

        window.requestAnimationFrame(function () {

            updateBackToTop();
            updateActiveNavigation();

            scrollScheduled = false;

        });

    }, {
        passive: true
    });

    window.addEventListener("resize", function () {

        updateActiveNavigation();
        updateBackToTop();

    });

    window.addEventListener("pageshow", function () {

        closeMenu();
        updateActiveNavigation();
        updateBackToTop();

    });

    closeMenu();
    updateActiveNavigation();
    updateBackToTop();

});