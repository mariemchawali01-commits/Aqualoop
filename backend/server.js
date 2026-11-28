require("dotenv").config();
const { recordOnHedera, isVerifiedOnHedera } = require("./hedera");
const { verifyCertificate } = require("./lab");

const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = 3000;

// =====================================
// FILE PATHS
// =====================================

const dataFolder = path.join(__dirname, "data");
const companiesFile = path.join(dataFolder, "companies.json");
const offersFile = path.join(dataFolder, "offers.json");
const requestsFile = path.join(dataFolder, "requests.json");
const dealsFile = path.join(dataFolder, "deals.json");

// =====================================
// MIDDLEWARE
// =====================================

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "frontend")));

// =====================================
// CREATE DATA FILES
// =====================================

if (!fs.existsSync(dataFolder)) {
    fs.mkdirSync(dataFolder, { recursive: true });
}

function initializeFile(file) {
    if (!fs.existsSync(file)) {
        fs.writeFileSync(file, "[]", "utf8");
    }
}

initializeFile(companiesFile);
initializeFile(offersFile);
initializeFile(requestsFile);
initializeFile(dealsFile);

// =====================================
// JSON FILE FUNCTIONS
// =====================================

function readData(file) {
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

function saveData(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 4), "utf8");
}

function readCompanies() {
    return readData(companiesFile);
}

// =====================================
// PASSWORD SECURITY
// =====================================

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");

    return { salt, hash };
}

function verifyPassword(password, salt, storedHash) {
    const hash = crypto.scryptSync(password, salt, 64);
    const savedHash = Buffer.from(storedHash, "hex");

    return (
        savedHash.length === hash.length &&
        crypto.timingSafeEqual(hash, savedHash)
    );
}

// =====================================
// GENERAL HELPERS
// =====================================

function getCompany(companyId) {
    if (typeof companyId !== "string" || !companyId.trim()) {
        return null;
    }

    return readCompanies().find(company => company.id === companyId) || null;
}

function isValidNumber(value, allowZero = false) {
    const number = Number(value);

    return (
        value !== undefined &&
        value !== null &&
        value !== "" &&
        Number.isFinite(number) &&
        (allowZero ? number >= 0 : number > 0)
    );
}

function getLatestBuyerRequest(requests, buyerId) {
    return requests
        .filter(request => request.buyerId === buyerId)
        .sort((a, b) => {
            return new Date(b.updatedAt || b.createdAt || 0) -
                new Date(a.updatedAt || a.createdAt || 0);
        })[0] || null;
}

function normalizeLocation(location) {
    return String(location || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ");
}

// Approximate coordinates of Tunisian city centers.
// Distances are straight-line distances, not road distances.

const cityCoordinates = {
    "tunis": [36.8065, 10.1815],
    "ariana": [36.8625, 10.1956],
    "ben arous": [36.7531, 10.2189],
    "manouba": [36.8080, 10.0960],
    "bizerte": [37.2744, 9.8739],
    "beja": [36.7256, 9.1817],
    "bou salem": [36.6110, 8.9690],
    "boussalem": [36.6110, 8.9690],
    "jendouba": [36.5011, 8.7802],
    "siliana": [36.0849, 9.3708],
    "zaghouan": [36.4029, 10.1429],
    "nabeul": [36.4513, 10.7357],
    "hammamet": [36.4000, 10.6167],
    "sousse": [35.8256, 10.6369],
    "monastir": [35.7770, 10.8262],
    "mahdia": [35.5047, 11.0622],
    "sfax": [34.7406, 10.7603],
    "kairouan": [35.6781, 10.0963],
    "kasserine": [35.1676, 8.8365],
    "gafsa": [34.4250, 8.7842],
    "tozeur": [33.9197, 8.1335],
    "gabes": [33.8815, 10.0982],
    "medenine": [33.3549, 10.5055],
    "tataouine": [32.9297, 10.4518],
    "kebili": [33.7044, 8.9690]
};

function getCoordinates(location) {
    const normalized = normalizeLocation(location);

    return cityCoordinates[normalized] || null;
}

function calculateDistance(locationA, locationB) {
    const pointA = getCoordinates(locationA);
    const pointB = getCoordinates(locationB);

    if (!pointA || !pointB) {
        return null;
    }

    const earthRadius = 6371;

    const lat1 = pointA[0] * Math.PI / 180;
    const lat2 = pointB[0] * Math.PI / 180;

    const deltaLat = (pointB[0] - pointA[0]) * Math.PI / 180;
    const deltaLon = (pointB[1] - pointA[1]) * Math.PI / 180;

    const a =
        Math.sin(deltaLat / 2) ** 2 +
        Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(deltaLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Number((earthRadius * c).toFixed(2));
}

// =====================================
// TECHNICAL COMPATIBILITY
// =====================================

function checkTechnicalCompatibility(offer, request) {
    const supplierValuesExist =
        isValidNumber(offer.ph, true) &&
        isValidNumber(offer.tds, true) &&
        isValidNumber(offer.conductivity, true);

    const buyerValuesExist =
        isValidNumber(request.minimumPh, true) &&
        isValidNumber(request.maximumPh, true) &&
        isValidNumber(request.maximumTds, true) &&
        isValidNumber(request.maximumConductivity, true);

    if (!supplierValuesExist || !buyerValuesExist) {
        return {
            compatible: false,
            status: "Missing technical data",
            details: {
                ph: "Missing data",
                tds: "Missing data",
                conductivity: "Missing data"
            }
        };
    }

    const phCompatible =
        offer.ph >= request.minimumPh &&
        offer.ph <= request.maximumPh;

    const tdsCompatible =
        offer.tds <= request.maximumTds;

    const conductivityCompatible =
        offer.conductivity <= request.maximumConductivity;

    return {
        compatible:
            phCompatible &&
            tdsCompatible &&
            conductivityCompatible,

        status:
            phCompatible &&
            tdsCompatible &&
            conductivityCompatible
                ? "Technically compatible"
                : "Technical incompatibility",

        details: {
            ph: phCompatible ? "Compatible" : "Not compatible",
            tds: tdsCompatible ? "Compatible" : "Not compatible",
            conductivity: conductivityCompatible
                ? "Compatible"
                : "Not compatible"
        }
    };
}

// Laboratory measurements (BOD5, COD, TSS) against the optional buyer limits.
// A limit is only checked if the buyer has defined it.

function getCertificateLimitFailures(certificate, request) {
    const limits = [
        ["bod5", "maximumBod5", "BOD5"],
        ["cod", "maximumCod", "COD"],
        ["tss", "maximumTss", "TSS"]
    ];

    const failed = [];

    limits.forEach(([measure, limit, label]) => {
        if (
            isValidNumber(request[limit], true) &&
            Number(certificate[measure]) > Number(request[limit])
        ) {
            failed.push(label);
        }
    });

    return failed;
}

// Same mandatory criteria as the matching system (without the Hedera checks).
// Used to make sure an offer still satisfies the request before a deal is made.

const qualityLevels = {
    "Secondary Treated": 1,
    "Tertiary Treated": 2,
    "Advanced Treated": 3
};

function getFailedCriteria(offer, request) {
    const failed = [];

    if (
        qualityLevels[offer.waterQuality] <
        qualityLevels[request.requiredWaterQuality]
    ) {
        failed.push("Water quality");
    }

    if (!checkTechnicalCompatibility(offer, request).compatible) {
        failed.push("Technical compatibility");
    }

    if (Number(offer.availableQuantity) < Number(request.requiredQuantity)) {
        failed.push("Quantity");
    }

    if (Number(offer.pricePerM3) > Number(request.maximumPricePerM3)) {
        failed.push("Price");
    }

    if (
        Number(offer.transportationCost) >
        Number(request.maximumTransportationCost)
    ) {
        failed.push("Transportation cost");
    }

    return failed;
}

// =====================================
// SERVER STATUS
// =====================================

app.get("/api/status", (req, res) => {
    res.json({
        message: "AquaLoop backend is running!"
    });
});

// =====================================
// COMPANY REGISTRATION
// =====================================

app.post("/api/companies/register", (req, res) => {
    try {
        const {
            companyName,
            email,
            password,
            location,
            industryType,
            accountType
        } = req.body;

        if (
            !companyName ||
            !email ||
            !password ||
            !location ||
            !industryType ||
            !accountType
        ) {
            return res.status(400).json({
                message: "Tous les champs sont obligatoires."
            });
        }

        if (!["Water Supplier", "Water Buyer"].includes(accountType)) {
            return res.status(400).json({
                message: "Account type invalide."
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                message: "Le mot de passe doit contenir au moins 8 caractères."
            });
        }

        const companies = readCompanies();
        const normalizedEmail = email.trim().toLowerCase();

        if (companies.some(company => company.email === normalizedEmail)) {
            return res.status(409).json({
                message: "Cette adresse email est déjà utilisée."
            });
        }

        const passwordData = hashPassword(password);

        const newCompany = {
            id: crypto.randomUUID(),
            companyName: companyName.trim(),
            email: normalizedEmail,
            passwordHash: passwordData.hash,
            passwordSalt: passwordData.salt,
            location: location.trim(),
            industryType: industryType.trim(),
            accountType,
            createdAt: new Date().toISOString()
        };

        companies.push(newCompany);
        saveData(companiesFile, companies);

        res.status(201).json({
            message: "Entreprise enregistrée avec succès !",
            company: {
                id: newCompany.id,
                companyName: newCompany.companyName,
                email: newCompany.email,
                location: newCompany.location,
                industryType: newCompany.industryType,
                accountType: newCompany.accountType
            }
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Erreur interne du serveur."
        });
    }
});

// =====================================
// COMPANY LOGIN
// =====================================

app.post("/api/companies/login", (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email et mot de passe obligatoires."
            });
        }

        const companies = readCompanies();
        const normalizedEmail = email.trim().toLowerCase();

        const company = companies.find(
            item => item.email === normalizedEmail
        );

        if (!company) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        const passwordIsValid = verifyPassword(
            password,
            company.passwordSalt,
            company.passwordHash
        );

        if (!passwordIsValid) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        res.json({
            message: "Connexion réussie !",
            company: {
                id: company.id,
                companyName: company.companyName,
                email: company.email,
                location: company.location,
                industryType: company.industryType,
                accountType: company.accountType
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Erreur interne du serveur."
        });
    }
});

// =====================================
// GET COMPANIES
// =====================================

app.get("/api/companies", (req, res) => {
    try {
        const safeCompanies = readCompanies().map(company => ({
            id: company.id,
            companyName: company.companyName,
            email: company.email,
            location: company.location,
            industryType: company.industryType,
            accountType: company.accountType,
            createdAt: company.createdAt
        }));

        res.json(safeCompanies);

    } catch (error) {
        console.error("Read companies error:", error);

        res.status(500).json({
            message: "Impossible de lire les entreprises."
        });
    }
});

// =====================================
// CREATE WATER OFFER - SUPPLIER
// =====================================

app.post("/api/offers", async (req, res) => {
    try {
        const {
            companyId,
            waterType,
            availableQuantity,
            waterQuality,
            ph,
            tds,
            conductivity,
            location,
            pricePerM3,
            transportationCost
        } = req.body;

        const company = getCompany(companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable. Veuillez vous reconnecter."
            });
        }

        if (company.accountType !== "Water Supplier") {
            return res.status(403).json({
                message: "Seuls les Water Suppliers peuvent créer des offres."
            });
        }

        if (
            !waterType ||
            !availableQuantity ||
            !waterQuality ||
            !location ||
            ph === undefined ||
            tds === undefined ||
            conductivity === undefined ||
            pricePerM3 === undefined ||
            transportationCost === undefined
        ) {
            return res.status(400).json({
                message: "Tous les champs de l'offre sont obligatoires."
            });
        }

        if (!["Treated Wastewater", "Recycled Water", "Other"].includes(waterType)) {
            return res.status(400).json({
                message: "Water type invalide."
            });
        }

        if (!["Secondary Treated", "Tertiary Treated", "Advanced Treated"].includes(waterQuality)) {
            return res.status(400).json({
                message: "Water quality invalide."
            });
        }

        if (
            !isValidNumber(availableQuantity) ||
            !isValidNumber(ph, true) ||
            Number(ph) > 14 ||
            !isValidNumber(tds, true) ||
            !isValidNumber(conductivity, true) ||
            !isValidNumber(pricePerM3, true) ||
            !isValidNumber(transportationCost, true)
        ) {
            return res.status(400).json({
                message: "Vérifiez la quantité, les valeurs techniques, le prix et le transport."
            });
        }

        const offers = readData(offersFile);

        const newOffer = {
            id: crypto.randomUUID(),
            supplierId: company.id,
            supplierName: company.companyName,
            waterType,
            availableQuantity: Number(availableQuantity),
            waterQuality,
            ph: Number(ph),
            tds: Number(tds),
            conductivity: Number(conductivity),
            location: String(location).trim(),
            pricePerM3: Number(pricePerM3),
            transportationCost: Number(transportationCost),
            createdAt: new Date().toISOString()
        };

        // Enregistrement sur Hedera (sans l'identifiant interne du fournisseur)
        const { supplierId, ...publicOffer } = newOffer;

        try {
            newOffer.hedera = await recordOnHedera("offer", publicOffer);
        } catch (hederaError) {
            console.error("Hedera error:", hederaError.message);

            return res.status(502).json({
                message: "Enregistrement sur Hedera impossible. Réessayez."
            });
        }

        newOffer.hederaTopicUrl =
            "https://hashscan.io/testnet/topic/" + process.env.HEDERA_TOPIC_ID;

        offers.push(newOffer);
        saveData(offersFile, offers);

        res.status(201).json({
            message: "Water offer saved successfully!",
            offer: newOffer
        });

    } catch (error) {
        console.error("Create offer error:", error);

        res.status(500).json({
            message: "Impossible d'enregistrer l'offre."
        });
    }
});

// =====================================
// GET OFFERS OF A SUPPLIER
// =====================================

app.get("/api/offers", (req, res) => {
    try {
        const company = getCompany(req.query.companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable."
            });
        }

        if (company.accountType !== "Water Supplier") {
            return res.status(403).json({
                message: "Accès réservé aux Water Suppliers."
            });
        }

        const offers = readData(offersFile).filter(
            offer => offer.supplierId === company.id
        );

        res.json(offers);

    } catch (error) {
        console.error("Read offers error:", error);

        res.status(500).json({
            message: "Impossible de lire les offres."
        });
    }
});

// =====================================
// CREATE OR UPDATE WATER REQUEST - BUYER
// =====================================

app.post("/api/requests", async (req, res) => {
    try {
        const {
            companyId,
            requiredQuantity,
            requiredWaterQuality,
            minimumPh,
            maximumPh,
            maximumTds,
            maximumConductivity,
            location,
            maximumPricePerM3,
            maximumTransportationCost
        } = req.body;

        const company = getCompany(companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable. Veuillez vous reconnecter."
            });
        }

        if (company.accountType !== "Water Buyer") {
            return res.status(403).json({
                message: "Seuls les Water Buyers peuvent créer des demandes."
            });
        }

        if (
            !requiredQuantity ||
            !requiredWaterQuality ||
            !location ||
            minimumPh === undefined ||
            maximumPh === undefined ||
            maximumTds === undefined ||
            maximumConductivity === undefined ||
            maximumPricePerM3 === undefined ||
            maximumTransportationCost === undefined
        ) {
            return res.status(400).json({
                message: "Tous les champs de la demande sont obligatoires."
            });
        }

        if (!["Secondary Treated", "Tertiary Treated", "Advanced Treated"].includes(requiredWaterQuality)) {
            return res.status(400).json({
                message: "Water quality invalide."
            });
        }

        if (
            !isValidNumber(requiredQuantity) ||
            !isValidNumber(minimumPh, true) ||
            !isValidNumber(maximumPh, true) ||
            Number(minimumPh) > 14 ||
            Number(maximumPh) > 14 ||
            Number(minimumPh) > Number(maximumPh) ||
            !isValidNumber(maximumTds, true) ||
            !isValidNumber(maximumConductivity, true) ||
            !isValidNumber(maximumPricePerM3, true) ||
            !isValidNumber(maximumTransportationCost, true)
        ) {
            return res.status(400).json({
                message: "Vérifiez les valeurs techniques, la quantité, le prix et le transport."
            });
        }

        const requests = readData(requestsFile);

        const existingRequest = getLatestBuyerRequest(
            requests,
            company.id
        );

        const now = new Date().toISOString();

        const updatedRequest = {
            id: existingRequest ? existingRequest.id : crypto.randomUUID(),
            buyerId: company.id,
            buyerName: company.companyName,

            requiredQuantity: Number(requiredQuantity),
            requiredWaterQuality,

            minimumPh: Number(minimumPh),
            maximumPh: Number(maximumPh),
            maximumTds: Number(maximumTds),
            maximumConductivity: Number(maximumConductivity),

            location: String(location).trim(),
            maximumPricePerM3: Number(maximumPricePerM3),
            maximumTransportationCost: Number(maximumTransportationCost),

            createdAt: existingRequest ? existingRequest.createdAt : now,
            updatedAt: now
        };

        const otherBuyersRequests = requests.filter(
            request => request.buyerId !== company.id
        );

        // Enregistrement sur Hedera (sans l'identifiant interne de l'acheteur)
        const { buyerId, ...publicRequest } = updatedRequest;

        try {
            updatedRequest.hedera = await recordOnHedera("request", publicRequest);
        } catch (hederaError) {
            console.error("Hedera error:", hederaError.message);

            return res.status(502).json({
                message: "Enregistrement sur Hedera impossible. Réessayez."
            });
        }

        updatedRequest.hederaTopicUrl =
            "https://hashscan.io/testnet/topic/" + process.env.HEDERA_TOPIC_ID;

        otherBuyersRequests.push(updatedRequest);
        saveData(requestsFile, otherBuyersRequests);

        res.status(existingRequest ? 200 : 201).json({
            message: existingRequest
                ? "Water request updated successfully!"
                : "Water request created successfully!",
            request: updatedRequest
        });

    } catch (error) {
        console.error("Create or update request error:", error);

        res.status(500).json({
            message: "Impossible d'enregistrer la demande."
        });
    }
});

// =====================================
// GET THE LATEST REQUEST OF A BUYER
// =====================================

app.get("/api/requests", (req, res) => {
    try {
        const company = getCompany(req.query.companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable."
            });
        }

        if (company.accountType !== "Water Buyer") {
            return res.status(403).json({
                message: "Accès réservé aux Water Buyers."
            });
        }

        const requests = readData(requestsFile);
        const latestRequest = getLatestBuyerRequest(requests, company.id);

        res.json(latestRequest ? [latestRequest] : []);

    } catch (error) {
        console.error("Read requests error:", error);

        res.status(500).json({
            message: "Impossible de lire les demandes."
        });
    }
});

// =====================================
// DELETE THE REQUEST OF A BUYER
// =====================================

app.delete("/api/requests", (req, res) => {
    try {
        const company = getCompany(req.query.companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable."
            });
        }

        if (company.accountType !== "Water Buyer") {
            return res.status(403).json({
                message: "Seuls les Water Buyers peuvent supprimer leurs demandes."
            });
        }

        const requests = readData(requestsFile);

        const remainingRequests = requests.filter(
            request => request.buyerId !== company.id
        );

        saveData(requestsFile, remainingRequests);

        res.json({
            message: "Water request deleted successfully!"
        });

    } catch (error) {
        console.error("Delete request error:", error);

        res.status(500).json({
            message: "Impossible de supprimer la demande."
        });
    }
});

// =====================================
// ACCEPT AN OFFER - BUYER (DEAL RECORDED ON HEDERA)
// =====================================

app.post("/api/deals", async (req, res) => {
    try {
        const { companyId, offerId } = req.body;

        const company = getCompany(companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable. Veuillez vous reconnecter."
            });
        }

        if (company.accountType !== "Water Buyer") {
            return res.status(403).json({
                message: "Seuls les Water Buyers peuvent accepter une offre."
            });
        }

        if (typeof offerId !== "string" || !offerId.trim()) {
            return res.status(400).json({
                message: "Offre invalide."
            });
        }

        const offer = readData(offersFile).find(item => item.id === offerId);

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable."
            });
        }

        const request = getLatestBuyerRequest(
            readData(requestsFile),
            company.id
        );

        if (!request) {
            return res.status(400).json({
                message: "Publish a water request first."
            });
        }

        const deals = readData(dealsFile);

        if (
            deals.some(
                deal => deal.offerId === offer.id && deal.buyerId === company.id
            )
        ) {
            return res.status(409).json({
                message: "You already accepted this offer."
            });
        }

        // The offer must exist unchanged on Hedera.
        const verified = await isVerifiedOnHedera(offer);

        if (!verified) {
            return res.status(400).json({
                message: "This offer is not verified on Hedera."
            });
        }

        // The offer must have a valid laboratory certificate.
        const certificate = await verifyCertificate(offer);

        if (!certificate) {
            return res.status(400).json({
                message: "This offer has no valid laboratory certificate."
            });
        }

        // The offer must still satisfy the buyer request,
        // using the laboratory measurements.
        const measuredOffer = {
            ...offer,
            ph: certificate.ph,
            tds: certificate.tds,
            conductivity: certificate.conductivity
        };

        const failedCriteria = [
            ...getFailedCriteria(measuredOffer, request),
            ...getCertificateLimitFailures(certificate, request)
        ];

        if (failedCriteria.length > 0) {
            return res.status(400).json({
                message:
                    "This offer no longer matches your request: " +
                    failedCriteria.join(", ")
            });
        }

        const quantity = Number(request.requiredQuantity);

        const newDeal = {
            id: crypto.randomUUID(),
            offerId: offer.id,
            requestId: request.id,
            certificateId: certificate.certificateId,
            supplierId: offer.supplierId,
            supplierName: offer.supplierName,
            buyerId: company.id,
            buyerName: company.companyName,
            quantity,
            pricePerM3: offer.pricePerM3,
            transportationCost: offer.transportationCost,
            estimatedTotal: Number(
                (quantity * offer.pricePerM3 + offer.transportationCost).toFixed(3)
            ),
            status: "Agreed",
            createdAt: new Date().toISOString()
        };

        // Public record on Hedera (without internal company identifiers)
        const { supplierId, buyerId, ...publicDeal } = newDeal;
        publicDeal.offerHederaSequence = offer.hedera.sequenceNumber;

        try {
            newDeal.hedera = await recordOnHedera("deal", publicDeal);
        } catch (hederaError) {
            console.error("Hedera error:", hederaError.message);

            return res.status(502).json({
                message: "Enregistrement sur Hedera impossible. Réessayez."
            });
        }

        newDeal.hederaTopicUrl =
            "https://hashscan.io/testnet/topic/" + process.env.HEDERA_TOPIC_ID;

        deals.push(newDeal);
        saveData(dealsFile, deals);

        res.status(201).json({
            message: "Deal agreed and recorded on Hedera!",
            deal: newDeal
        });

    } catch (error) {
        console.error("Create deal error:", error);

        res.status(500).json({
            message: "Impossible d'enregistrer l'accord."
        });
    }
});

// =====================================
// GET DEALS OF A COMPANY (SUPPLIER OR BUYER)
// =====================================

app.get("/api/deals", (req, res) => {
    try {
        const company = getCompany(req.query.companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable."
            });
        }

        const deals = readData(dealsFile)
            .filter(
                deal =>
                    deal.buyerId === company.id ||
                    deal.supplierId === company.id
            )
            .map(({ buyerId, supplierId, ...publicDeal }) => publicDeal);

        res.json(deals);

    } catch (error) {
        console.error("Read deals error:", error);

        res.status(500).json({
            message: "Impossible de lire les accords."
        });
    }
});

// =====================================
// WATER MATCHING SYSTEM
// =====================================

app.get("/api/matches", async (req, res) => {
    try {
        const company = getCompany(req.query.companyId);

        if (!company) {
            return res.status(401).json({
                message: "Entreprise introuvable. Veuillez vous reconnecter."
            });
        }

        if (company.accountType !== "Water Buyer") {
            return res.status(403).json({
                message: "Matching access is reserved for Water Buyers."
            });
        }

        const allRequests = readData(requestsFile);

        const request = getLatestBuyerRequest(
            allRequests,
            company.id
        );

        if (!request) {
            return res.json({
                totalMatches: 0,
                totalOffersChecked: 0,
                rejectedOffers: [],
                matches: [],
                message: "Publish a water request first."
            });
        }

        const offers = readData(offersFile);

        // Vérification de chaque offre sur Hedera (via Mirror Node)
        const verifiedOffers = {};

        await Promise.all(
            offers.map(async offer => {
                verifiedOffers[offer.id] = await isVerifiedOnHedera(offer);
            })
        );

        // Vérification des certificats de laboratoire (signature + Hedera)
        const certificates = {};

        await Promise.all(
            offers.map(async offer => {
                certificates[offer.id] = await verifyCertificate(offer);
            })
        );

        const matches = [];
        const rejectedOffers = [];

        offers.forEach(offer => {
            const qualityCompatible =
                qualityLevels[offer.waterQuality] >=
                qualityLevels[request.requiredWaterQuality];

            const quantitySufficient =
                Number(offer.availableQuantity) >=
                Number(request.requiredQuantity);

            const certificate = certificates[offer.id];

            // Technical values come from the laboratory certificate (not from the supplier)
            const measuredOffer = certificate
                ? {
                    ...offer,
                    ph: certificate.ph,
                    tds: certificate.tds,
                    conductivity: certificate.conductivity
                }
                : offer;

            const technical = checkTechnicalCompatibility(measuredOffer, request);

            const priceWithinBudget =
                Number(offer.pricePerM3) <=
                Number(request.maximumPricePerM3);

            const transportWithinBudget =
                Number(offer.transportationCost) <=
                Number(request.maximumTransportationCost);

            const distanceKm = calculateDistance(
                offer.location,
                request.location
            );

            const failedCriteria = [];

            if (!qualityCompatible) failedCriteria.push("Water quality");
            if (!technical.compatible) failedCriteria.push("Technical compatibility");
            if (!quantitySufficient) failedCriteria.push("Quantity");
            if (!priceWithinBudget) failedCriteria.push("Price");
            if (!transportWithinBudget) failedCriteria.push("Transportation cost");
            if (!verifiedOffers[offer.id]) failedCriteria.push("Hedera verification");

            if (!certificate) {
                failedCriteria.push("Laboratory certificate");
            } else {
                failedCriteria.push(
                    ...getCertificateLimitFailures(certificate, request)
                );
            }

            const isPotentialMatch = failedCriteria.length === 0;

            const commonResult = {
                offerId: offer.id,
                supplierName: offer.supplierName,
                waterType: offer.waterType,

                availableQuantity: offer.availableQuantity,
                requiredQuantity: request.requiredQuantity,

                waterQuality: offer.waterQuality,
                requiredWaterQuality: request.requiredWaterQuality,

                ph: measuredOffer.ph,
                tds: measuredOffer.tds,
                conductivity: measuredOffer.conductivity,

                minimumPh: request.minimumPh,
                maximumPh: request.maximumPh,
                maximumTds: request.maximumTds,
                maximumConductivity: request.maximumConductivity,

                supplierLocation: offer.location,
                buyerLocation: request.location,
                distanceKm,

                pricePerM3: offer.pricePerM3,
                maximumPricePerM3: request.maximumPricePerM3,

                transportationCost: offer.transportationCost,
                maximumTransportationCost: request.maximumTransportationCost,

                criteria: {
                    waterQuality: qualityCompatible ? "Compatible" : "Not compatible",
                    technical: technical.status,
                    ph: technical.details.ph,
                    tds: technical.details.tds,
                    conductivity: technical.details.conductivity,
                    quantity: quantitySufficient ? "Sufficient" : "Insufficient",
                    location: distanceKm === null
                        ? "Distance unavailable: enter a recognized Tunisian city"
                        : distanceKm + " km (approximate straight-line distance)",
                    price: priceWithinBudget ? "Within budget" : "Over budget",
                    transportation: transportWithinBudget
                        ? "Within budget"
                        : "Over budget",
                    hedera: verifiedOffers[offer.id]
                        ? "Verified on Hedera"
                        : "Not verified on Hedera"
                },

                certificate: certificate
                    ? {
                        certificateId: certificate.certificateId,
                        labName: certificate.labName,
                        analysisDate: certificate.analysisDate,
                        bod5: certificate.bod5,
                        cod: certificate.cod,
                        tss: certificate.tss,
                        hedera: certificate.hedera,
                        hederaTopicUrl:
                            "https://hashscan.io/testnet/topic/" +
                            process.env.HEDERA_TOPIC_ID
                    }
                    : null,

                failedCriteria,
                createdAt: offer.createdAt
            };

            if (isPotentialMatch) {
                matches.push({
                    ...commonResult,
                    status: "Potential Match",
                    technicalVerification:
                        "Laboratory and expert verification required."
                });
            } else {
                rejectedOffers.push({
                    ...commonResult,
                    status: "Not a match"
                });
            }
        });

        // Best known distances first.
        // If distances are equal or unavailable, compare transport cost, then water price.

        matches.sort((a, b) => {
            if (a.distanceKm !== null && b.distanceKm === null) return -1;
            if (a.distanceKm === null && b.distanceKm !== null) return 1;

            if (a.distanceKm !== null && b.distanceKm !== null) {
                if (a.distanceKm !== b.distanceKm) {
                    return a.distanceKm - b.distanceKm;
                }
            }

            if (a.transportationCost !== b.transportationCost) {
                return a.transportationCost - b.transportationCost;
            }

            return a.pricePerM3 - b.pricePerM3;
        });

        res.json({
            totalMatches: matches.length,
            totalOffersChecked: offers.length,
            totalRejected: rejectedOffers.length,
            matches,
            rejectedOffers,
            message: matches.length
                ? "Potential matches found."
                : "No offer satisfies all mandatory matching criteria."
        });

    } catch (error) {
        console.error("Matching error:", error);

        res.status(500).json({
            message: "Impossible de calculer les correspondances."
        });
    }
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, "127.0.0.1", () => {
    console.log(
        `AquaLoop server running at http://localhost:${PORT}`
    );
});