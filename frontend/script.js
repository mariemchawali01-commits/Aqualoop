/* =========================
   EXPLORE AQUA LOOP
========================= */

const startButton = document.getElementById("startButton");
const message = document.getElementById("message");

startButton.addEventListener("click", function () {
    message.textContent =
        "Welcome to AquaLoop Tunisia! Explore our sustainable water reuse platform.";

    document.getElementById("how-it-works").scrollIntoView({
        behavior: "smooth"
    });
});


/* =========================
   CURRENT COMPANY
========================= */

let currentCompany = null;


/* =========================
   VALIDATION FUNCTIONS
========================= */

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function validatePassword(password) {
    const errors = [];

    if (password.length < 8) {
        errors.push("At least 8 characters are required.");
    }

    if (!/[A-Z]/.test(password)) {
        errors.push("Add at least one uppercase letter.");
    }

    if (!/[a-z]/.test(password)) {
        errors.push("Add at least one lowercase letter.");
    }

    if (!/[0-9]/.test(password)) {
        errors.push("Add at least one number.");
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
        errors.push("Add at least one special character.");
    }

    return errors;
}

function showError(inputId, errorId, text) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);

    error.textContent = text;

    input.classList.toggle("input-error", Boolean(text));
    input.classList.toggle(
        "input-valid",
        !text && input.value.length > 0
    );

    input.setAttribute("aria-invalid", text ? "true" : "false");
}

function clearError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);

    error.textContent = "";

    input.classList.remove("input-error", "input-valid");
    input.removeAttribute("aria-invalid");
}

function readNumber(id) {
    return Number(document.getElementById(id).value);
}

function isValidNonNegativeInput(id) {
    const input = document.getElementById(id);

    return (
        input.value.trim() !== "" &&
        Number.isFinite(Number(input.value)) &&
        Number(input.value) >= 0
    );
}

function addParagraph(container, text) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    container.appendChild(paragraph);
}

// Shows the Hedera proof (message number, transaction ID, HashScan link)
function addHederaProof(card, item) {
    if (!item || !item.hedera) {
        return;
    }

    addParagraph(
        card,
        "Recorded on Hedera - message #" + item.hedera.sequenceNumber
    );

    addParagraph(
        card,
        "Transaction ID: " + item.hedera.transactionId
    );

    if (
        typeof item.hederaTopicUrl === "string" &&
        item.hederaTopicUrl.startsWith("https://hashscan.io/")
    ) {
        const link = document.createElement("a");
        link.href = item.hederaTopicUrl;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "View proof on HashScan";
        card.appendChild(link);
    }
}


/* =========================
   REGISTRATION VALIDATION
========================= */

const registrationForm = document.getElementById("registrationForm");
const registrationMessage = document.getElementById("registrationMessage");
const registerButton = document.getElementById("registerButton");

function validateRegistration() {
    let valid = true;

    const companyName =
        document.getElementById("companyName").value.trim();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    const location =
        document.getElementById("location").value.trim();

    const industryType =
        document.getElementById("industryType").value;

    const accountType =
        document.getElementById("accountType").value;

    if (companyName.length < 2) {
        showError(
            "companyName",
            "companyNameError",
            "Company name must contain at least 2 characters."
        );
        valid = false;
    } else {
        clearError("companyName", "companyNameError");
    }

    if (!isValidEmail(email)) {
        showError(
            "email",
            "emailError",
            "Enter a valid email, for example company@example.com."
        );
        valid = false;
    } else {
        clearError("email", "emailError");
    }

    const passwordErrors = validatePassword(password);

    if (passwordErrors.length > 0) {
        showError(
            "password",
            "passwordError",
            passwordErrors.join(" ")
        );
        valid = false;
    } else {
        clearError("password", "passwordError");
    }

    if (location.length < 2) {
        showError(
            "location",
            "locationError",
            "Please enter a valid company location."
        );
        valid = false;
    } else {
        clearError("location", "locationError");
    }

    if (!industryType) {
        showError(
            "industryType",
            "industryTypeError",
            "Please select your industry."
        );
        valid = false;
    } else {
        clearError("industryType", "industryTypeError");
    }

    if (!["Water Supplier", "Water Buyer"].includes(accountType)) {
        showError(
            "accountType",
            "accountTypeError",
            "Please select Water Supplier or Water Buyer."
        );
        valid = false;
    } else {
        clearError("accountType", "accountTypeError");
    }

    return valid;
}

const registrationFields = [
    ["companyName", "companyNameError"],
    ["email", "emailError"],
    ["password", "passwordError"],
    ["location", "locationError"],
    ["industryType", "industryTypeError"],
    ["accountType", "accountTypeError"]
];

registrationFields.forEach(([inputId]) => {
    const input = document.getElementById(inputId);

    input.addEventListener("input", validateRegistration);
    input.addEventListener("change", validateRegistration);
});


/* =========================
   COMPANY REGISTRATION
========================= */

registrationForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    registrationMessage.textContent = "";
    registrationMessage.style.color = "red";

    if (!validateRegistration()) {
        registrationMessage.textContent =
            "Please correct the errors before registering.";

        document.querySelector(".input-error")?.focus();
        return;
    }

    const companyData = {
        companyName: document.getElementById("companyName").value.trim(),
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
        location: document.getElementById("location").value.trim(),
        industryType: document.getElementById("industryType").value,
        accountType: document.getElementById("accountType").value
    };

    registerButton.disabled = true;
    registerButton.textContent = "Registering...";
    registrationMessage.textContent = "Please wait...";

    try {
        const response = await fetch("/api/companies/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(companyData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Registration failed.");
        }

        registrationMessage.style.color = "green";
        registrationMessage.textContent =
            result.message + " You can now log in.";

        registrationForm.reset();

        registrationFields.forEach(([inputId, errorId]) => {
            clearError(inputId, errorId);
        });

        document.getElementById("loginEmail").value =
            companyData.email;

        document.getElementById("login").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        registrationMessage.style.color = "red";
        registrationMessage.textContent = error.message;

    } finally {
        registerButton.disabled = false;
        registerButton.textContent = "Register Company";
    }
});


/* =========================
   LOGIN VALIDATION
========================= */

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

function validateLogin() {
    let valid = true;

    const email =
        document.getElementById("loginEmail").value.trim();

    const password =
        document.getElementById("loginPassword").value;

    if (!isValidEmail(email)) {
        showError(
            "loginEmail",
            "loginEmailError",
            "Enter a valid email address."
        );
        valid = false;
    } else {
        clearError("loginEmail", "loginEmailError");
    }

    if (!password) {
        showError(
            "loginPassword",
            "loginPasswordError",
            "Password is required."
        );
        valid = false;
    } else {
        clearError("loginPassword", "loginPasswordError");
    }

    return valid;
}

document.getElementById("loginEmail").addEventListener(
    "input",
    validateLogin
);

document.getElementById("loginPassword").addEventListener(
    "input",
    validateLogin
);


/* =========================
   COMPANY LOGIN
========================= */

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    loginMessage.textContent = "";
    loginMessage.style.color = "red";

    if (!validateLogin()) {
        loginMessage.textContent =
            "Please correct the login information.";

        document.querySelector("#loginForm .input-error")?.focus();
        return;
    }

    const loginData = {
        email: document.getElementById("loginEmail").value.trim(),
        password: document.getElementById("loginPassword").value
    };

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    loginMessage.textContent = "Checking your account...";

    try {
        const response = await fetch("/api/companies/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(loginData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Login failed.");
        }

        currentCompany = result.company;

        loginMessage.textContent = "";
        loginForm.reset();

        clearError("loginEmail", "loginEmailError");
        clearError("loginPassword", "loginPasswordError");

        await showDashboard(currentCompany);

    } catch (error) {
        loginMessage.style.color = "red";
        loginMessage.textContent = error.message;

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
});


/* =========================
   CLEAR DASHBOARD
========================= */

function clearDashboard() {
    document.getElementById("offerForm").reset();
    document.getElementById("requestForm").reset();

    ["offerMessage", "requestMessage"].forEach(id => {
        document.getElementById(id).textContent = "";
    });

    [
        "supplierOffers",
        "buyerRequests",
        "matchingOffers",
        "supplierDeals",
        "buyerDeals"
    ].forEach(id => {
        const element = document.getElementById(id);

        if (element) {
            element.replaceChildren();
        }
    });
}


/* =========================
   DISPLAY DASHBOARD
========================= */

async function showDashboard(company) {
    clearDashboard();

    const dashboard = document.getElementById("dashboard");

    const publicSections = [
        "home",
        "about",
        "how-it-works",
        "sectors",
        "register",
        "login",
        "contact"
    ];

    publicSections.forEach(id => {
        document.getElementById(id).hidden = true;
    });

    const isSupplier = company.accountType === "Water Supplier";

    document.getElementById("dashboardTitle").textContent =
        isSupplier ? "Supplier Dashboard" : "Buyer Dashboard";

    document.getElementById("dashboardWelcome").textContent =
        "Welcome to AquaLoop, " + company.companyName + "!";

    document.getElementById("dashboardRole").textContent =
        company.accountType;

    document.getElementById("dashboardDescription").textContent =
        isSupplier
            ? "Publish and manage your treated water offers."
            : "Publish your water needs and discover suitable suppliers.";

    document.getElementById("dashboardCompany").textContent =
        "Company: " + company.companyName;

    document.getElementById("dashboardLocation").textContent =
        "Location: " + company.location;

    document.getElementById("dashboardIndustry").textContent =
        "Industry: " + company.industryType;

    document.getElementById("supplierPanel").hidden = !isSupplier;
    document.getElementById("buyerPanel").hidden = isSupplier;

    document.getElementById("offerLocation").value =
        company.location;

    document.getElementById("requestLocation").value =
        company.location;

    dashboard.hidden = false;

    dashboard.scrollIntoView({
        behavior: "smooth"
    });

    if (isSupplier) {
        await loadSupplierOffers();
    } else {
        await loadBuyerRequests();
        await loadBuyerMatches();
    }

    await loadDeals();
}


/* =========================
   DISPLAY DEALS (RECORDED ON HEDERA)
========================= */

function ensureDealsSection(panelId, containerId) {
    let container = document.getElementById(containerId);

    if (container) {
        return container;
    }

    const panel = document.getElementById(panelId);

    const title = document.createElement("h3");
    title.textContent = "My Deals (recorded on Hedera)";

    container = document.createElement("div");
    container.id = containerId;

    panel.append(title, container);

    return container;
}

async function loadDeals() {
    if (!currentCompany) {
        return;
    }

    const isSupplier = currentCompany.accountType === "Water Supplier";

    const container = ensureDealsSection(
        isSupplier ? "supplierPanel" : "buyerPanel",
        isSupplier ? "supplierDeals" : "buyerDeals"
    );

    container.textContent = "Loading your deals...";

    try {
        const response = await fetch(
            "/api/deals?companyId=" +
            encodeURIComponent(currentCompany.id)
        );

        const deals = await response.json();

        if (!response.ok) {
            throw new Error(deals.message || "Could not load deals.");
        }

        container.replaceChildren();

        if (deals.length === 0) {
            container.textContent = "No deals yet.";
            return;
        }

        deals.forEach(deal => {
            const card = document.createElement("div");
            card.className = "data-card";

            const title = document.createElement("h3");
            title.textContent = isSupplier
                ? "Deal with buyer: " + deal.buyerName
                : "Deal with supplier: " + deal.supplierName;

            card.appendChild(title);

            addParagraph(card, "Status: " + deal.status);
            addParagraph(card, "Quantity: " + deal.quantity + " m³");
            addParagraph(card, "Price: " + deal.pricePerM3 + " TND/m³");
            addParagraph(card, "Transportation cost: " + deal.transportationCost + " TND");
            addParagraph(card, "Estimated total: " + deal.estimatedTotal + " TND");

            addHederaProof(card, deal);

            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}


/* =========================
   DISPLAY SAVED OFFERS
========================= */

async function loadSupplierOffers() {
    const container = document.getElementById("supplierOffers");

    container.textContent = "Loading your offers...";

    try {
        const response = await fetch(
            "/api/offers?companyId=" +
            encodeURIComponent(currentCompany.id)
        );

        const offers = await response.json();

        if (!response.ok) {
            throw new Error(offers.message || "Could not load offers.");
        }

        container.replaceChildren();

        if (offers.length === 0) {
            container.textContent =
                "You have not published any water offers yet.";
            return;
        }

        offers.forEach(offer => {
            const card = document.createElement("div");
            card.className = "data-card";

            const title = document.createElement("h3");
            title.textContent = offer.waterType;

            card.appendChild(title);

            addParagraph(card, "Quantity: " + offer.availableQuantity + " m³");
            addParagraph(card, "Water quality: " + offer.waterQuality);
            addParagraph(card, "pH: " + offer.ph);
            addParagraph(card, "TDS: " + offer.tds + " mg/L");
            addParagraph(card, "Conductivity: " + offer.conductivity + " µS/cm");
            addParagraph(card, "Location: " + offer.location);
            addParagraph(card, "Price: " + offer.pricePerM3 + " TND/m³");
            addParagraph(card, "Transportation cost: " + offer.transportationCost + " TND");

            addHederaProof(card, offer);

            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}


/* =========================
   SUPPLIER WATER OFFER FORM
========================= */

const offerForm = document.getElementById("offerForm");

offerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const offerMessage = document.getElementById("offerMessage");

    if (!currentCompany) {
        offerMessage.style.color = "red";
        offerMessage.textContent = "Please log in first.";
        return;
    }

    const offerData = {
        companyId: currentCompany.id,

        waterType: document.getElementById("waterType").value,
        availableQuantity: document.getElementById("availableQuantity").value,
        waterQuality: document.getElementById("waterQuality").value,

        ph: document.getElementById("supplierPh").value,
        tds: document.getElementById("supplierTds").value,
        conductivity: document.getElementById("supplierConductivity").value,

        location: document.getElementById("offerLocation").value.trim(),
        pricePerM3: document.getElementById("offerPrice").value,
        transportationCost: document.getElementById("supplierTransport").value
    };

    if (
        !isValidNonNegativeInput("supplierPh") ||
        readNumber("supplierPh") > 14 ||
        !isValidNonNegativeInput("supplierTds") ||
        !isValidNonNegativeInput("supplierConductivity")
    ) {
        offerMessage.style.color = "red";
        offerMessage.textContent =
            "Enter valid pH (0–14), TDS and conductivity values.";
        return;
    }

    offerMessage.style.color = "red";
    offerMessage.textContent = "Saving your offer...";

    try {
        const response = await fetch("/api/offers", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(offerData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not save offer.");
        }

        offerMessage.style.color = "green";
        offerMessage.textContent = result.message;

        offerForm.reset();

        document.getElementById("offerLocation").value =
            currentCompany.location;

        await loadSupplierOffers();

    } catch (error) {
        offerMessage.style.color = "red";
        offerMessage.textContent = error.message;
    }
});


/* =========================
   DISPLAY SAVED REQUESTS
========================= */

async function loadBuyerRequests() {
    const container = document.getElementById("buyerRequests");
    const requestMessage = document.getElementById("requestMessage");

    container.textContent = "Loading your requests...";

    try {
        const response = await fetch(
            "/api/requests?companyId=" +
            encodeURIComponent(currentCompany.id)
        );

        const requests = await response.json();

        if (!response.ok) {
            throw new Error(requests.message || "Could not load requests.");
        }

        container.replaceChildren();

        if (requests.length === 0) {
            container.textContent =
                "You have not published any water requests yet.";
            return;
        }

        requests.forEach(request => {
            const card = document.createElement("div");
            card.className = "data-card";

            const title = document.createElement("h3");
            title.textContent = "Water Request";
            card.appendChild(title);

            addParagraph(card, "Required quantity: " + request.requiredQuantity + " m³");
            addParagraph(card, "Required water quality: " + request.requiredWaterQuality);
            addParagraph(card, "Minimum pH: " + request.minimumPh);
            addParagraph(card, "Maximum pH: " + request.maximumPh);
            addParagraph(card, "Maximum TDS: " + request.maximumTds + " mg/L");
            addParagraph(card, "Maximum conductivity: " + request.maximumConductivity + " µS/cm");
            addParagraph(card, "Location: " + request.location);
            addParagraph(card, "Maximum price: " + request.maximumPricePerM3 + " TND/m³");
            addParagraph(card, "Maximum transportation cost: " + request.maximumTransportationCost + " TND");

            addHederaProof(card, request);

            // EDIT REQUEST BUTTON
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit Request";

            editButton.addEventListener("click", function () {
                document.getElementById("requiredQuantity").value =
                    request.requiredQuantity;

                document.getElementById("requiredWaterQuality").value =
                    request.requiredWaterQuality;

                document.getElementById("minimumPh").value =
                    request.minimumPh;

                document.getElementById("maximumPh").value =
                    request.maximumPh;

                document.getElementById("maximumTds").value =
                    request.maximumTds;

                document.getElementById("maximumConductivity").value =
                    request.maximumConductivity;

                document.getElementById("requestLocation").value =
                    request.location;

                document.getElementById("maximumPrice").value =
                    request.maximumPricePerM3;

                document.getElementById("buyerTransport").value =
                    request.maximumTransportationCost;

                requestMessage.style.color = "blue";
                requestMessage.textContent =
                    "Edit your request below, then click Publish Water Request to save the changes.";

                document.getElementById("requestForm").scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            });

            // DELETE REQUEST BUTTON
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete Request";

            deleteButton.addEventListener("click", async function () {
                const confirmed = window.confirm(
                    "Are you sure you want to delete your water request?"
                );

                if (!confirmed) {
                    return;
                }

                deleteButton.disabled = true;
                deleteButton.textContent = "Deleting...";

                try {
                    const deleteResponse = await fetch(
                        "/api/requests?companyId=" +
                        encodeURIComponent(currentCompany.id),
                        {
                            method: "DELETE"
                        }
                    );

                    const deleteResult = await deleteResponse.json();

                    if (!deleteResponse.ok) {
                        throw new Error(
                            deleteResult.message ||
                            "Could not delete the request."
                        );
                    }

                    requestMessage.style.color = "green";
                    requestMessage.textContent = deleteResult.message;

                    document.getElementById("requestForm").reset();

                    document.getElementById("requestLocation").value =
                        currentCompany.location;

                    await loadBuyerRequests();
                    await loadBuyerMatches();

                } catch (error) {
                    requestMessage.style.color = "red";
                    requestMessage.textContent = error.message;

                    deleteButton.disabled = false;
                    deleteButton.textContent = "Delete Request";
                }
            });

            card.append(editButton, deleteButton);
            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}


/* =========================
   DISPLAY MATCHING OFFERS
========================= */

async function loadBuyerMatches() {
    const container = document.getElementById("matchingOffers");

    if (!currentCompany) {
        container.textContent = "Please log in to view matching offers.";
        return;
    }

    container.textContent = "Searching for suitable water offers...";

    try {
        const response = await fetch(
            "/api/matches?companyId=" +
            encodeURIComponent(currentCompany.id)
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Could not calculate matching offers."
            );
        }

        container.replaceChildren();

        if (result.totalOffersChecked === 0) {
            container.textContent =
                "No supplier offers are available yet.";
            return;
        }

        const summary = document.createElement("p");

        summary.textContent =
            result.totalMatches + " potential match(es) found from " +
            result.totalOffersChecked + " offer(s) checked.";

        container.appendChild(summary);

        if (result.matches.length === 0) {
            addParagraph(
                container,
                "No offer satisfies all mandatory matching criteria."
            );
        }

        // DISPLAY ACCEPTED POTENTIAL MATCHES

        result.matches.forEach(match => {
            const card = document.createElement("div");
            card.className = "data-card";

            const title = document.createElement("h3");
            title.textContent =
                "Potential Match - Supplier: " + match.supplierName;

            card.appendChild(title);

            addParagraph(card, "Water type: " + match.waterType);
            addParagraph(card, "Available quantity: " + match.availableQuantity + " m³");
            addParagraph(card, "Required quantity: " + match.requiredQuantity + " m³");

            addParagraph(card, "Water quality: " + match.waterQuality);
            addParagraph(card, "Required water quality: " + match.requiredWaterQuality);
            addParagraph(card, "Water quality check: " + match.criteria.waterQuality);

            addParagraph(card, "Supplier pH: " + match.ph);
            addParagraph(card, "Required pH range: " + match.minimumPh + " - " + match.maximumPh);
            addParagraph(card, "pH check: " + match.criteria.ph);

            addParagraph(card, "Supplier TDS: " + match.tds + " mg/L");
            addParagraph(card, "Maximum TDS: " + match.maximumTds + " mg/L");
            addParagraph(card, "TDS check: " + match.criteria.tds);

            addParagraph(card, "Supplier conductivity: " + match.conductivity + " µS/cm");
            addParagraph(card, "Maximum conductivity: " + match.maximumConductivity + " µS/cm");
            addParagraph(card, "Conductivity check: " + match.criteria.conductivity);

            addParagraph(card, "Technical compatibility: " + match.criteria.technical);

            addParagraph(card, "Supplier location: " + match.supplierLocation);
            addParagraph(card, "Buyer location: " + match.buyerLocation);

            addParagraph(
                card,
                "Distance: " +
                (match.distanceKm === null
                    ? "Unavailable - city not recognized"
                    : match.distanceKm + " km (approximate)")
            );

            addParagraph(card, "Price: " + match.pricePerM3 + " TND/m³");
            addParagraph(card, "Maximum price: " + match.maximumPricePerM3 + " TND/m³");
            addParagraph(card, "Price check: " + match.criteria.price);

            addParagraph(card, "Transportation cost: " + match.transportationCost + " TND");
            addParagraph(card, "Maximum transportation cost: " + match.maximumTransportationCost + " TND");
            addParagraph(card, "Transportation check: " + match.criteria.transportation);

            addParagraph(card, "Hedera check: " + match.criteria.hedera);
                        if (match.certificate) {
                addParagraph(
                    card,
                    "Laboratory certificate: " + match.certificate.certificateId
                );

                addParagraph(
                    card,
                    "Issued by: " + match.certificate.labName +
                    " (analysis date: " + match.certificate.analysisDate + ")"
                );

                addParagraph(
                    card,
                    "Laboratory measurements - BOD5: " + match.certificate.bod5 +
                    " mg/L | COD: " + match.certificate.cod +
                    " mg/L | TSS: " + match.certificate.tss + " mg/L"
                );

                addHederaProof(card, {
                    hedera: match.certificate.hedera,
                    hederaTopicUrl: match.certificate.hederaTopicUrl
                });
            }

            const warning = document.createElement("p");
            warning.textContent =
                "Important: This is a potential match only. " +
                "Laboratory analysis and expert technical verification " +
                "are required before accepting or using this water.";

            card.appendChild(warning);

            // ACCEPT OFFER BUTTON (deal recorded on Hedera)
            const acceptButton = document.createElement("button");
            acceptButton.type = "button";
            acceptButton.textContent = "Accept offer and record on Hedera";

            const dealStatus = document.createElement("p");
            dealStatus.setAttribute("role", "status");

            acceptButton.addEventListener("click", async function () {
                const confirmed = window.confirm(
                    "Accept this offer and record the agreement on Hedera?"
                );

                if (!confirmed) {
                    return;
                }

                acceptButton.disabled = true;
                acceptButton.textContent = "Recording on Hedera...";
                dealStatus.style.color = "black";
                dealStatus.textContent = "Please wait...";

                try {
                    const dealResponse = await fetch("/api/deals", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            companyId: currentCompany.id,
                            offerId: match.offerId
                        })
                    });

                    const dealResult = await dealResponse.json();

                    if (!dealResponse.ok) {
                        throw new Error(
                            dealResult.message ||
                            "Could not record the deal."
                        );
                    }

                    dealStatus.style.color = "green";
                    dealStatus.textContent = dealResult.message;
                    acceptButton.textContent = "Deal recorded";

                    await loadDeals();

                } catch (error) {
                    dealStatus.style.color = "red";
                    dealStatus.textContent = error.message;

                    acceptButton.disabled = false;
                    acceptButton.textContent =
                        "Accept offer and record on Hedera";
                }
            });

            card.append(acceptButton, dealStatus);
            container.appendChild(card);
        });

        // DISPLAY REJECTED OFFERS AND REASONS

        if (result.rejectedOffers && result.rejectedOffers.length > 0) {
            const rejectedTitle = document.createElement("h3");
            rejectedTitle.textContent = "Offers That Do Not Match";
            container.appendChild(rejectedTitle);

            result.rejectedOffers.forEach(offer => {
                const card = document.createElement("div");
                card.className = "data-card";

                const title = document.createElement("h4");
                title.textContent =
                    "Supplier: " + offer.supplierName + " - Not a Match";

                card.appendChild(title);

                addParagraph(
                    card,
                    "Failed criteria: " + offer.failedCriteria.join(", ")
                );

                addParagraph(
                    card,
                    "Water quality: " + offer.criteria.waterQuality
                );

                addParagraph(
                    card,
                    "Technical compatibility: " + offer.criteria.technical
                );

                addParagraph(
                    card,
                    "pH: " + offer.criteria.ph
                );

                addParagraph(
                    card,
                    "TDS: " + offer.criteria.tds
                );

                addParagraph(
                    card,
                    "Conductivity: " + offer.criteria.conductivity
                );

                addParagraph(
                    card,
                    "Quantity: " + offer.criteria.quantity
                );

                addParagraph(
                    card,
                    "Price: " + offer.criteria.price
                );

                addParagraph(
                    card,
                    "Transportation: " + offer.criteria.transportation
                );

                addParagraph(
                    card,
                    "Hedera: " + offer.criteria.hedera
                );

                addParagraph(
                    card,
                    "Distance: " +
                    (offer.distanceKm === null
                        ? "Unavailable"
                        : offer.distanceKm + " km (approximate)")
                );

                container.appendChild(card);
            });
        }

    } catch (error) {
        container.textContent = error.message;
    }
}


/* =========================
   BUYER WATER REQUEST FORM
========================= */

const requestForm = document.getElementById("requestForm");

requestForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const requestMessage = document.getElementById("requestMessage");

    if (!currentCompany) {
        requestMessage.style.color = "red";
        requestMessage.textContent = "Please log in first.";
        return;
    }

    const minimumPh = readNumber("minimumPh");
    const maximumPh = readNumber("maximumPh");

    if (
        !isValidNonNegativeInput("minimumPh") ||
        !isValidNonNegativeInput("maximumPh") ||
        minimumPh > 14 ||
        maximumPh > 14 ||
        minimumPh > maximumPh ||
        !isValidNonNegativeInput("maximumTds") ||
        !isValidNonNegativeInput("maximumConductivity")
    ) {
        requestMessage.style.color = "red";
        requestMessage.textContent =
            "Check your technical values. pH must be between 0 and 14, and minimum pH cannot exceed maximum pH.";
        return;
    }

    const requestData = {
        companyId: currentCompany.id,

        requiredQuantity:
            document.getElementById("requiredQuantity").value,

        requiredWaterQuality:
            document.getElementById("requiredWaterQuality").value,

        minimumPh:
            document.getElementById("minimumPh").value,

        maximumPh:
            document.getElementById("maximumPh").value,

        maximumTds:
            document.getElementById("maximumTds").value,

        maximumConductivity:
            document.getElementById("maximumConductivity").value,

        location:
            document.getElementById("requestLocation").value.trim(),

        maximumPricePerM3:
            document.getElementById("maximumPrice").value,

        maximumTransportationCost:
            document.getElementById("buyerTransport").value
    };

    requestMessage.style.color = "red";
    requestMessage.textContent = "Saving your request...";

    try {
        const response = await fetch("/api/requests", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not save request.");
        }

        requestMessage.style.color = "green";
        requestMessage.textContent = result.message;

        requestForm.reset();

        document.getElementById("requestLocation").value =
            currentCompany.location;

        await loadBuyerRequests();
        await loadBuyerMatches();

    } catch (error) {
        requestMessage.style.color = "red";
        requestMessage.textContent = error.message;
    }
});


/* =========================
   LOGOUT
========================= */

const logoutButton = document.getElementById("logoutButton");

logoutButton.addEventListener("click", function () {
    currentCompany = null;
    clearDashboard();

    document.getElementById("dashboard").hidden = true;

    document.getElementById("supplierPanel").hidden = true;
    document.getElementById("buyerPanel").hidden = true;

    const publicSections = [
        "home",
        "about",
        "how-it-works",
        "sectors",
        "register",
        "login",
        "contact"
    ];

    publicSections.forEach(id => {
        document.getElementById(id).hidden = false;
    });

    loginMessage.textContent = "";

    document.getElementById("home").scrollIntoView({
        behavior: "smooth"
    });
});