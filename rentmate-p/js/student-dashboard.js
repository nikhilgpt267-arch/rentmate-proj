import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    getDocs,
    query,
    where,
    addDoc,
    updateDoc,
    doc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// ELEMENTS
const studentName = document.getElementById("studentName");
const welcomeName = document.getElementById("welcomeName");
const propertyList = document.getElementById("studentPropertyList");
const searchBtn = document.getElementById("searchBtn");
const searchCity = document.getElementById("searchCity");
const searchType = document.getElementById("searchType");
const logoutBtn = document.getElementById("logoutBtn");

// PROFILE MANAGEMENT
const openProfileBtn = document.getElementById("openProfileBtn");
const profileModal = document.getElementById("profileModal");
const closeProfileBtn = document.getElementById("closeProfileBtn");
const profileForm = document.getElementById("profileForm");
const profileFullName = document.getElementById("profileFullName");
const profilePhone = document.getElementById("profilePhone");
const profileMessage = document.getElementById("profileMessage");
const saveProfileBtn = document.getElementById("saveProfileBtn");

let userDocumentId = null;

// MY ENQUIRIES
const studentEnquiryList = document.getElementById("studentEnquiryList");

// PROPERTY DETAILS MODAL
const propertyModal = document.getElementById("propertyModal");
const closeModal = document.getElementById("closeModal");
const modalPropertyImage = document.getElementById("modalPropertyImage");
const modalPropertyTitle = document.getElementById("modalPropertyTitle");
const modalCity = document.getElementById("modalCity");
const modalAddress = document.getElementById("modalAddress");
const modalRent = document.getElementById("modalRent");
const modalType = document.getElementById("modalType");
const modalRooms = document.getElementById("modalRooms");
const modalGender = document.getElementById("modalGender");
const modalFurnishing = document.getElementById("modalFurnishing");
const modalDescription = document.getElementById("modalDescription");
const modalEnquiryBtn = document.getElementById("modalEnquiryBtn");

// ENQUIRY MODAL
const enquiryModal = document.getElementById("enquiryModal");
const closeEnquiryModal = document.getElementById("closeEnquiryModal");
const enquiryPropertyTitle = document.getElementById("enquiryPropertyTitle");
const enquiryMessage = document.getElementById("enquiryMessage");
const submitEnquiryBtn = document.getElementById("submitEnquiryBtn");
const enquirySuccessMessage = document.getElementById("enquirySuccessMessage");

let allProperties = [];
let currentStudent = null;
let studentData = null;
let selectedProperty = null;


// ===============================
// AUTHENTICATION
// ===============================

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    currentStudent = user;

    try {

        const userQuery = query(
            collection(db, "users"),
            where("uid", "==", user.uid)
        );

        const userSnapshot = await getDocs(userQuery);

        if (!userSnapshot.empty) {

            studentData = userSnapshot.docs[0].data();
            userDocumentId = userSnapshot.docs[0].id;

            if (profileFullName) {
                profileFullName.value = studentData.fullName || "";
            }

            if (profilePhone) {
                profilePhone.value =
                    studentData.phone || studentData.phoneNumber || "";
            }

            if (studentName) {
                studentName.textContent = studentData.fullName || "Student";
            }

            if (welcomeName) {
                welcomeName.textContent = studentData.fullName || "Student";
            }
        }

        await loadProperties();
        await loadStudentEnquiries();

    } catch (error) {

        console.error("Dashboard loading error:", error);

        propertyList.innerHTML =
            "<p>Unable to load dashboard information.</p>";

    }

});


// ===============================
// LOAD PROPERTIES
// ===============================

async function loadProperties() {

    propertyList.innerHTML = "<p>Loading properties...</p>";

    try {

        const snapshot = await getDocs(collection(db, "properties"));

        allProperties = [];

        snapshot.forEach((propertyDoc) => {

            const property = propertyDoc.data();

            if (property.status === "Active") {

                allProperties.push({
                    id: propertyDoc.id,
                    ...property
                });

            }

        });

        displayProperties(allProperties);

    } catch (error) {

        console.error("Property loading error:", error);

        propertyList.innerHTML =
            "<p>Unable to load properties. Please try again.</p>";

    }

}


// ===============================
// DISPLAY PROPERTIES
// ===============================

function displayProperties(properties) {

    propertyList.innerHTML = "";

    if (properties.length === 0) {

        propertyList.innerHTML = `
            <div class="empty-property">
                <p>No properties found.</p>
            </div>
        `;

        return;

    }

    properties.forEach((property) => {

        const card = document.createElement("div");

        card.className = "property-card";

        const imageURL = property.imageURLs?.[0] || "";

        card.innerHTML = `
            <img src="${imageURL}" alt="Property image" class="property-image">

            <div class="property-card-content">

                <h3>${property.title || "Property"}</h3>

                <p>📍 ${property.city || "Location unavailable"}</p>

                <p>💰 ₹${property.rent || 0}/month</p>

                <p>🏠 ${property.type || "Property"}</p>

                <p>🛏️ ${property.rooms || 0} rooms available</p>

                <button class="details-btn">🔍 View Details</button>

                <button class="enquiry-btn">📩 Send Enquiry</button>

            </div>
        `;

        // IMAGE ERROR HANDLING

        const image = card.querySelector("img");

        image.onerror = function () {
            this.style.display = "none";
        };

        // SEND ENQUIRY

        card.querySelector(".enquiry-btn").addEventListener("click", () => {
            sendEnquiry(property);
        });

        // VIEW DETAILS

        card.querySelector(".details-btn").addEventListener("click", () => {
            showPropertyDetails(property);
        });

        propertyList.appendChild(card);

    });

}


// ===============================
// PROPERTY DETAILS MODAL
// ===============================

function showPropertyDetails(property) {

    selectedProperty = property;

    modalPropertyTitle.textContent = property.title || "Property";
    modalCity.textContent = property.city || "N/A";
    modalAddress.textContent = property.address || "N/A";
    modalRent.textContent = `₹${property.rent || 0}/month`;
    modalType.textContent = property.type || "N/A";
    modalRooms.textContent = `${property.rooms || 0} rooms`;
    modalGender.textContent = property.gender || "N/A";
    modalFurnishing.textContent = property.furnishing || "N/A";

    modalDescription.textContent =
        property.description || "No description available.";

    // GET ALL PROPERTY IMAGES

    const images = property.imageURLs || [];

    // DISPLAY FIRST IMAGE AS MAIN IMAGE

    if (images.length > 0) {

        modalPropertyImage.src = images[0];
        modalPropertyImage.style.display = "block";

    } else {

        modalPropertyImage.style.display = "none";

    }

    // REMOVE PREVIOUS GALLERY

    const oldGallery = document.getElementById("propertyImageGallery");

    if (oldGallery) {
        oldGallery.remove();
    }

    // CREATE GALLERY WHEN MULTIPLE IMAGES EXIST

    if (images.length > 1) {

        const gallery = document.createElement("div");

        gallery.id = "propertyImageGallery";
        gallery.className = "property-image-gallery";

        images.forEach((imageURL, index) => {

            const thumbnail = document.createElement("img");

            thumbnail.src = imageURL;
            thumbnail.className = "property-gallery-thumbnail";
            thumbnail.alt = `Property image ${index + 1}`;

            if (index === 0) {
                thumbnail.classList.add("active-thumbnail");
            }

            thumbnail.addEventListener("click", () => {

                modalPropertyImage.src = imageURL;

                gallery.querySelectorAll("img").forEach((img) => {
                    img.classList.remove("active-thumbnail");
                });

                thumbnail.classList.add("active-thumbnail");

            });

            gallery.appendChild(thumbnail);

        });

        modalPropertyImage.insertAdjacentElement("afterend", gallery);

    }

    propertyModal.classList.add("active");

}


// ===============================
// CLOSE PROPERTY DETAILS MODAL
// ===============================

closeModal.addEventListener("click", () => {
    propertyModal.classList.remove("active");
});

propertyModal.addEventListener("click", (event) => {

    if (event.target === propertyModal) {
        propertyModal.classList.remove("active");
    }

});


// ===============================
// ENQUIRY FROM DETAILS MODAL
// ===============================

modalEnquiryBtn.addEventListener("click", () => {

    if (selectedProperty) {

        propertyModal.classList.remove("active");
        sendEnquiry(selectedProperty);

    }

});


// ===============================
// OPEN ENQUIRY MODAL
// ===============================

function sendEnquiry(property) {

    selectedProperty = property;

    enquiryPropertyTitle.textContent = property.title || "Property";

    enquiryMessage.value = "";

    enquirySuccessMessage.textContent = "";
    enquirySuccessMessage.classList.remove("show");

    submitEnquiryBtn.disabled = false;
    submitEnquiryBtn.textContent = "Send Message";

    enquiryModal.classList.add("active");

}


// ===============================
// CLOSE ENQUIRY MODAL
// ===============================

closeEnquiryModal.addEventListener("click", () => {
    enquiryModal.classList.remove("active");
});

enquiryModal.addEventListener("click", (event) => {

    if (event.target === enquiryModal) {
        enquiryModal.classList.remove("active");
    }

});


// ===============================
// SUBMIT ENQUIRY
// ===============================

submitEnquiryBtn.addEventListener("click", async () => {

    const message = enquiryMessage.value.trim();

    if (!message) {

        enquirySuccessMessage.textContent = "Please enter a message.";
        enquirySuccessMessage.classList.add("show");
        enquiryMessage.focus();

        return;

    }

    if (!selectedProperty || !currentStudent) {

        enquirySuccessMessage.textContent =
            "Unable to send enquiry. Please try again.";

        enquirySuccessMessage.classList.add("show");

        return;

    }

    submitEnquiryBtn.disabled = true;
    submitEnquiryBtn.textContent = "Sending...";

    enquirySuccessMessage.classList.remove("show");
    enquirySuccessMessage.textContent = "";

    try {

        await addDoc(collection(db, "enquiries"), {

            propertyID: selectedProperty.id,
            propertyTitle: selectedProperty.title,
            ownerID: selectedProperty.ownerID,
            studentID: currentStudent.uid,
            studentName: studentData?.fullName || "Student",
            studentEmail: currentStudent.email,
            message: message,
            status: "Pending",
            createdAt: new Date()

        });

        enquirySuccessMessage.textContent =
            "🎉 Your enquiry has been sent successfully!";

        enquirySuccessMessage.classList.add("show");

        enquiryMessage.value = "";
        submitEnquiryBtn.textContent = "Sent Successfully!";

        await loadStudentEnquiries();

    } catch (error) {

        console.error("Enquiry error:", error);

        enquirySuccessMessage.textContent =
            "Unable to send enquiry. Please try again.";

        enquirySuccessMessage.classList.add("show");

        submitEnquiryBtn.disabled = false;
        submitEnquiryBtn.textContent = "Send Message";

    }

});


// ===============================
// LOAD STUDENT ENQUIRIES
// ===============================

async function loadStudentEnquiries() {

    if (!studentEnquiryList || !currentStudent) {
        return;
    }

    studentEnquiryList.innerHTML =
        "<p>Loading your enquiries...</p>";

    try {

        const enquiryQuery = query(
            collection(db, "enquiries"),
            where("studentID", "==", currentStudent.uid)
        );

        const snapshot = await getDocs(enquiryQuery);

        studentEnquiryList.innerHTML = "";

        if (snapshot.empty) {

            studentEnquiryList.innerHTML = `
                <div class="empty-enquiries">
                    <p>You haven't sent any enquiries yet.</p>
                </div>
            `;

            return;

        }

        const enquiries = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data()
        }));

        // SORT NEWEST FIRST

        enquiries.sort((a, b) => {

            const dateA = a.createdAt?.toDate
                ? a.createdAt.toDate()
                : new Date(a.createdAt || 0);

            const dateB = b.createdAt?.toDate
                ? b.createdAt.toDate()
                : new Date(b.createdAt || 0);

            return dateB - dateA;

        });

        enquiries.forEach((enquiry) => {

            const card = document.createElement("div");

            card.className = "student-enquiry-card";

            const status = enquiry.status || "Pending";
            const statusClass = status.toLowerCase();

            const date = enquiry.createdAt?.toDate
                ? enquiry.createdAt.toDate().toLocaleDateString()
                : "Date unavailable";

            card.innerHTML = `
                <div class="student-enquiry-content">

                    <h3>${enquiry.propertyTitle || "Property"}</h3>

                    <p>
                        <strong>Your message:</strong>
                        ${enquiry.message || ""}
                    </p>

                    <p>
                        <strong>Date:</strong>
                        ${date}
                    </p>

                    <div class="enquiry-status ${statusClass}">
                        ${status}
                    </div>

                </div>
            `;

            studentEnquiryList.appendChild(card);

        });

    } catch (error) {

        console.error("Student enquiries loading error:", error);

        studentEnquiryList.innerHTML =
            "<p>Unable to load your enquiries.</p>";

    }

}


// ===============================
// CLOSE MODALS USING ESCAPE
// ===============================

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {

        propertyModal.classList.remove("active");
        enquiryModal.classList.remove("active");

        if (profileModal) {
            profileModal.classList.remove("active");
        }

    }

});


// ===============================
// SEARCH
// ===============================

searchBtn.addEventListener("click", () => {

    const city = searchCity.value.trim().toLowerCase();
    const type = searchType.value;

    const filteredProperties = allProperties.filter((property) => {

        const propertyCity = property.city
            ? property.city.toLowerCase()
            : "";

        const cityMatch = !city || propertyCity.includes(city);
        const typeMatch = !type || property.type === type;

        return cityMatch && typeMatch;

    });

    displayProperties(filteredProperties);

});


// ===============================
// SEARCH USING ENTER
// ===============================

searchCity.addEventListener("keypress", (event) => {

    if (event.key === "Enter") {
        searchBtn.click();
    }

});


// ===============================
// PROFILE MANAGEMENT
// ===============================

if (openProfileBtn && profileModal) {

    openProfileBtn.addEventListener("click", () => {

        if (profileFullName) {
            profileFullName.value = studentData?.fullName || "";
        }

        if (profilePhone) {
            profilePhone.value =
                studentData?.phone || studentData?.phoneNumber || "";
        }

        if (profileMessage) {
            profileMessage.textContent = "";
        }

        profileModal.classList.add("active");

    });

}


if (closeProfileBtn && profileModal) {

    closeProfileBtn.addEventListener("click", () => {
        profileModal.classList.remove("active");
    });

}


if (profileModal) {

    profileModal.addEventListener("click", (event) => {

        if (event.target === profileModal) {
            profileModal.classList.remove("active");
        }

    });

}


if (profileForm) {

    profileForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const fullName = profileFullName.value.trim();
        const phone = profilePhone.value.trim();

        if (!fullName) {

            profileMessage.textContent =
                "Please enter your full name.";

            return;

        }

        if (!currentStudent || !userDocumentId) {

            profileMessage.textContent =
                "Unable to identify your profile. Please refresh and try again.";

            return;

        }

        saveProfileBtn.disabled = true;
        saveProfileBtn.textContent = "Saving...";
        profileMessage.textContent = "";

        try {

            await updateDoc(
                doc(db, "users", userDocumentId),
                {
                    fullName: fullName,
                    phone: phone
                }
            );

            studentData = {
                ...studentData,
                fullName: fullName,
                phone: phone
            };

            if (studentName) {
                studentName.textContent = fullName;
            }

            if (welcomeName) {
                welcomeName.textContent = fullName;
            }

            profileMessage.textContent =
                "Profile updated successfully!";

        } catch (error) {

            console.error("Profile update error:", error);

            profileMessage.textContent =
                "Unable to save profile. Please try again.";

        } finally {

            saveProfileBtn.disabled = false;
            saveProfileBtn.textContent = "Save Changes";

        }

    });

}


// ===============================
// LOGOUT
// ===============================

logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

        window.location.href = "login.html";

    } catch (error) {

        console.error("Logout error:", error);

        alert("Unable to logout. Please try again.");

    }

});