
document.addEventListener("DOMContentLoaded", function () {

    const canvas = document.getElementById("revenueChart");

    const emptyState = document.getElementById(
        "revenueEmptyState"
    );

    const labelsElement = document.getElementById(
        "revenue-labels"
    );

    const valuesElement = document.getElementById(
        "revenue-values"
    );

    if (
        !canvas ||
        !labelsElement ||
        !valuesElement
    ) {
        return;
    }

    function showChartError(message) {

        canvas.hidden = true;

        if (emptyState) {

            emptyState.hidden = false;

            const paragraph = emptyState.querySelector("p");

            if (paragraph) {
                paragraph.textContent = message;
            }
        }
    }

    if (typeof Chart === "undefined") {

        showChartError(
            "Unable to load the revenue chart. Check your internet connection."
        );

        return;
    }

    try {

        const labels = JSON.parse(
            labelsElement.textContent
        );

        const values = JSON.parse(
            valuesElement.textContent
        );

        if (
            !Array.isArray(labels) ||
            !Array.isArray(values) ||
            labels.length !== 7 ||
            values.length !== 7 ||
            !values.every(value =>
                typeof value === "number" &&
                Number.isFinite(value) &&
                value >= 0
            )
        ) {

            throw new Error("Invalid revenue data.");
        }

        const currencyFormatter = new Intl.NumberFormat(
            "en-IN",
            {
                style: "currency",
                currency: "INR",
                minimumFractionDigits: 2
            }
        );

        const axisFormatter = new Intl.NumberFormat(
            "en-IN",
            {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0
            }
        );

        canvas.hidden = false;

        if (emptyState) {
            emptyState.hidden = true;
        }

        const ctx = canvas.getContext("2d");

        new Chart(ctx, {

            type: "bar",

            data: {

                labels: labels,

                datasets: [

                    {
                        label: "Daily Revenue",

                        data: values,

                        backgroundColor: "#df507c",

                        hoverBackgroundColor: "#c83b68",

                        borderColor: "#df507c",

                        borderWidth: 1,

                        borderRadius: 6,

                        borderSkipped: false,

                        maxBarThickness: 42
                    }

                ]
            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                animation: {
                    duration: window.matchMedia(
                        "(prefers-reduced-motion: reduce)"
                    ).matches ? 0 : 700
                },

                interaction: {
                    mode: "index",
                    intersect: false
                },

                plugins: {

                    legend: {
                        display: false
                    },

                    tooltip: {

                        backgroundColor: "#24202a",

                        titleColor: "#ffffff",

                        bodyColor: "#ffffff",

                        padding: 12,

                        cornerRadius: 8,

                        callbacks: {

                            label: function (context) {

                                return "Revenue: " +
                                    currencyFormatter.format(
                                        context.parsed.y
                                    );
                            }
                        }
                    }
                },

                scales: {

                    x: {

                        grid: {
                            display: false
                        },

                        ticks: {

                            color: "#807986",

                            font: {
                                size: 11
                            },

                            maxRotation: 0
                        },

                        border: {
                            display: false
                        }
                    },

                    y: {

                        beginAtZero: true,

                        suggestedMax: values.every(
                            value => value === 0
                        ) ? 100 : undefined,

                        grid: {
                            color: "#ebe7ed"
                        },

                        border: {
                            display: false
                        },

                        ticks: {

                            color: "#807986",

                            precision: 0,

                            maxTicksLimit: 6,

                            callback: function (value) {

                                return axisFormatter.format(value);
                            }
                        }
                    }
                }
            }
        });

    } catch (error) {

        console.error(
            "Revenue chart error:",
            error
        );

        showChartError(
            "Unable to display the revenue chart."
        );
    }

});
