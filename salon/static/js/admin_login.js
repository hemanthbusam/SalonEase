
document.addEventListener("DOMContentLoaded", function () {

    const adminLoginForm =
        document.getElementById("adminLoginForm");

    const username =
        document.getElementById("username");

    const password =
        document.getElementById("password");

    const togglePassword =
        document.getElementById("togglePassword");

    const usernameError =
        document.getElementById("usernameError");

    const passwordError =
        document.getElementById("passwordError");

    const loginBtn =
        document.getElementById("loginBtn");

    const loginBtnText =
        document.getElementById("loginBtnText");

    const loginSpinner =
        document.getElementById("loginSpinner");

    const formMessage =
        document.getElementById("formMessage");

    let isSubmitting = false;

    adminLoginForm.noValidate = true;

    username.setAttribute(
        "aria-describedby",
        "usernameError"
    );

    password.setAttribute(
        "aria-describedby",
        "passwordError"
    );

    function showFieldError(input, errorElement, message) {

        errorElement.textContent = message;

        input.setAttribute("aria-invalid", "true");

        input.closest(".input-wrapper")
            .classList.add("invalid");

    }

    function clearFieldError(input, errorElement) {

        errorElement.textContent = "";

        input.removeAttribute("aria-invalid");

        input.closest(".input-wrapper")
            .classList.remove("invalid");

    }

    function validateUsername() {

        const value = username.value.trim();

        if (value === "") {

            showFieldError(

                username,
                usernameError,
                "Please enter your username."

            );

            return false;

        }

        if (value.length > 150) {

            showFieldError(

                username,
                usernameError,
                "Username cannot exceed 150 characters."

            );

            return false;

        }

        clearFieldError(username, usernameError);

        return true;

    }

    function validatePassword() {

        if (password.value.length === 0) {

            showFieldError(

                password,
                passwordError,
                "Please enter your password."

            );

            return false;

        }

        clearFieldError(password, passwordError);

        return true;

    }

    function clearFormMessage() {

        formMessage.textContent = "";

        formMessage.className = "form-message";

    }

    function showFormMessage(text, type) {

        formMessage.textContent = text;

        formMessage.className =
            "form-message " + type;

    }

    function showLoading() {

        isSubmitting = true;

        loginBtn.disabled = true;

        togglePassword.disabled = true;

        loginBtnText.textContent = "Signing In...";

        loginSpinner.hidden = false;

        adminLoginForm.setAttribute(
            "aria-busy",
            "true"
        );

        showFormMessage(

            "Verifying your credentials. Please wait.",
            ""

        );

    }

    function resetLoading() {

        isSubmitting = false;

        loginBtn.disabled = false;

        togglePassword.disabled = false;

        loginBtnText.textContent = "Sign In";

        loginSpinner.hidden = true;

        adminLoginForm.removeAttribute("aria-busy");

        clearFormMessage();

    }

    function hidePassword() {

        password.type = "password";

        togglePassword.textContent = "Show";

        togglePassword.setAttribute(
            "aria-label",
            "Show password"
        );

        togglePassword.setAttribute(
            "aria-pressed",
            "false"
        );

    }

    togglePassword.addEventListener(

        "click",

        function () {

            if (isSubmitting) {

                return;

            }

            const isHidden =
                password.type === "password";

            if (isHidden) {

                password.type = "text";

                togglePassword.textContent = "Hide";

                togglePassword.setAttribute(
                    "aria-label",
                    "Hide password"
                );

                togglePassword.setAttribute(
                    "aria-pressed",
                    "true"
                );

            } else {

                hidePassword();

            }

        }

    );

    username.addEventListener(

        "input",

        function () {

            clearFieldError(
                username,
                usernameError
            );

            clearFormMessage();

        }

    );

    password.addEventListener(

        "input",

        function () {

            clearFieldError(
                password,
                passwordError
            );

            clearFormMessage();

        }

    );

    username.addEventListener(

        "blur",

        function () {

            if (username.value.length > 0) {

                validateUsername();

            }

        }

    );

    password.addEventListener(

        "blur",

        function () {

            if (password.value.length > 0) {

                validatePassword();

            }

        }

    );

    adminLoginForm.addEventListener(

        "submit",

        function (event) {

            if (isSubmitting) {

                event.preventDefault();

                return;

            }

            clearFormMessage();

            username.value = username.value.trim();

            const isUsernameValid =
                validateUsername();

            const isPasswordValid =
                validatePassword();

            if (!isUsernameValid || !isPasswordValid) {

                event.preventDefault();

                showFormMessage(

                    "Please enter valid login details.",
                    "error"

                );

                if (!isUsernameValid) {

                    username.focus();

                } else {

                    password.focus();

                }

                return;

            }

            hidePassword();

            showLoading();

        }

    );

    window.addEventListener(

        "pageshow",

        function (event) {

            if (event.persisted) {

                resetLoading();

                hidePassword();

                password.value = "";

                clearFieldError(
                    username,
                    usernameError
                );

                clearFieldError(
                    password,
                    passwordError
                );

            }

        }

    );

    resetLoading();

    hidePassword();

});
