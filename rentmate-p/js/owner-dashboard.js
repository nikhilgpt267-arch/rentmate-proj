import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    query,
    where,
    deleteDoc,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { uploadMultipleImages } from "./cloudinary.js";

// ===============================
// ELEMENTS
// ===============================

const ownerName = document.getElementById("ownerName");
const welcomeOwner = document.getElementById("welcomeOwner");
const propertyForm = document.getElementById("propertyForm");
const propertyMessage = document.getElementById("propertyMessage");
const ownerPropertyList = document.getElementById("ownerPropertyList");
const totalProperties = document.getElementById("totalProperties");
const logoutBtn = document.getElementById("logoutBtn");
const ownerEnquiryList = document.getElementById("ownerEnquiryList");

const propertyFormHeading = document.getElementById("propertyFormHeading");
const propertySubmitBtn = document.getElementById("propertySubmitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const propertyImage = document.getElementById("propertyImage");
const existingImagesContainer =
    document.getElementById("existingImagesContainer");

// ===============================
// OWNER PROFILE ELEMENTS
// ===============================

const openProfileBtn = document.getElementById("openProfileBtn");
const profileModal = document.getElementById("profileModal");
const closeProfileBtn = document.getElementById("closeProfileBtn");
const profileForm = document.getElementById("profileForm");
const profileFullName = document.getElementById("profileFullName");
const profilePhone = document.getElementById("profilePhone");
const profileMessage = document.getElementById("profileMessage");
const saveProfileBtn = document.getElementById("saveProfileBtn");

let ownerUserDocId = null;

let currentOwner = null;
let editingPropertyId = null;

let existingImageURLs = [];
let newImageFiles = [];



// ===============================
// AUTHENTICATION
// ===============================

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    currentOwner = user;

    try {

        const userQuery = query(
            collection(db, "users"),
            where("uid", "==", user.uid)
        );

        const userSnapshot = await getDocs(userQuery);

        if (!userSnapshot.empty) {

            const userDoc = userSnapshot.docs[0];

            ownerUserDocId = userDoc.id;

            const userData = userDoc.data();

            ownerName.textContent = userData.fullName || "Owner";

            welcomeOwner.textContent = userData.fullName || "Owner";
        }

        await loadProperties();

        await loadEnquiries();

    } catch (error) {

        console.error("Dashboard error:", error);

    }

});



// ===============================
// IMAGE MANAGEMENT
// ===============================

// Add selected files to our temporary image list

propertyImage.addEventListener("change", () => {

    const selectedFiles = Array.from(propertyImage.files);

    newImageFiles.push(...selectedFiles);

    // Clear input so the same file can be selected again
    propertyImage.value = "";

    renderImages();

});



// Display existing images and newly selected images

function renderImages() {

    if (!existingImagesContainer) return;

    existingImagesContainer.innerHTML = "";

    // Existing images

    existingImageURLs.forEach((imageURL, index) => {

        const imageCard = document.createElement("div");

        imageCard.className = "image-preview-card";

        imageCard.innerHTML = `
            <img src="${imageURL}" alt="Property image">

            <button type="button" class="remove-image-btn">
                Remove
            </button>
        `;

        imageCard.querySelector("img").addEventListener("error", function () {
            this.style.display = "none";
        });

        imageCard.querySelector(".remove-image-btn")
            .addEventListener("click", () => {

                existingImageURLs.splice(index, 1);

                renderImages();

            });

        existingImagesContainer.appendChild(imageCard);

    });


    // Newly selected images

    newImageFiles.forEach((file, index) => {

        const imageCard = document.createElement("div");

        imageCard.className = "image-preview-card";

        const imageURL = URL.createObjectURL(file);

        imageCard.innerHTML = `
            <img src="${imageURL}" alt="New property image">

            <button type="button" class="remove-image-btn">
                Remove
            </button>
        `;

        imageCard.querySelector(".remove-image-btn")
            .addEventListener("click", () => {

                URL.revokeObjectURL(imageURL);

                newImageFiles.splice(index, 1);

                renderImages();

            });

        existingImagesContainer.appendChild(imageCard);

    });

}



// ===============================
// ADD / UPDATE PROPERTY
// ===============================

propertyForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    propertyMessage.textContent = "";

    propertyMessage.style.color = "blue";

    try {

        const title = document.getElementById("propertyTitle").value.trim();

        const type = document.getElementById("propertyType").value;

        const city = document.getElementById("propertyCity").value.trim();

        const address = document.getElementById("propertyAddress").value.trim();

        const rent = Number(document.getElementById("propertyRent").value);

        const rooms = Number(document.getElementById("availableRooms").value);

        const gender = document.getElementById("genderPreference").value;

        const furnishing = document.getElementById("furnishing").value;

        const description =
            document.getElementById("propertyDescription").value.trim();


        propertySubmitBtn.disabled = true;


        // ===============================
        // EDIT MODE
        // ===============================

        if (editingPropertyId) {

            propertyMessage.textContent = "Updating property...";

            let imageURLs = [...existingImageURLs];


            // Upload newly selected images

            if (newImageFiles.length > 0) {

                propertyMessage.textContent = "Uploading new images...";

                const uploadedImages =
                    await uploadMultipleImages(newImageFiles);

                imageURLs.push(...uploadedImages);

            }


            await updateDoc(
                doc(db, "properties", editingPropertyId),
                {
                    title,
                    type,
                    city,
                    address,
                    rent,
                    rooms,
                    gender,
                    furnishing,
                    description,
                    imageURLs
                }
            );


            propertyMessage.textContent =
                "Property updated successfully!";

            propertyMessage.style.color = "green";


            resetPropertyForm();

            await loadProperties();

        }


        // ===============================
        // ADD MODE
        // ===============================

        else {

            if (newImageFiles.length === 0) {

                propertyMessage.textContent =
                    "Please select property images.";

                propertyMessage.style.color = "red";

                propertySubmitBtn.disabled = false;

                return;

            }


            propertyMessage.textContent = "Uploading property images...";

            const imageURLs =
                await uploadMultipleImages(newImageFiles);


            await addDoc(collection(db, "properties"), {

                title,
                type,
                city,
                address,
                rent,
                rooms,
                gender,
                furnishing,
                description,

                imageURLs,

                ownerID: currentOwner.uid,

                status: "Active",

                createdAt: new Date()

            });


            propertyMessage.textContent =
                "Property added successfully!";

            propertyMessage.style.color = "green";


            resetPropertyForm();

            await loadProperties();

        }

    } catch (error) {

        console.error("Property save error:", error);

        propertyMessage.textContent =
            editingPropertyId
                ? "Error updating property."
                : "Error adding property.";

        propertyMessage.style.color = "red";

    } finally {

        propertySubmitBtn.disabled = false;

    }

});



// ===============================
// LOAD OWNER PROPERTIES
// ===============================

async function loadProperties() {

    const propertyQuery = query(
        collection(db, "properties"),
        where("ownerID", "==", currentOwner.uid)
    );

    const snapshot = await getDocs(propertyQuery);

    ownerPropertyList.innerHTML = "";

    let count = 0;


    snapshot.forEach((propertyDoc) => {

        const property = propertyDoc.data();

        count++;


        const card = document.createElement("div");

        card.className = "property-card";


        card.innerHTML = `

            <img
                src="${property.imageURLs && property.imageURLs.length > 0
                    ? property.imageURLs[0]
                    : ""}"
                alt="Property image"
            >

            <div class="property-card-content">

                <h3>${property.title || "Untitled Property"}</h3>

                <p>📍 ${property.city || ""}</p>

                <p>💰 ₹${property.rent || 0}/month</p>

                <p>🏠 ${property.type || ""}</p>

                <p>🛏️ ${property.rooms || 0} rooms available</p>

                <button class="edit-property-btn">
                    ✏️ Edit Property
                </button>

                <button class="delete-property-btn">
                    🗑️ Delete Property
                </button>

            </div>

        `;


        // IMAGE ERROR HANDLING

        const image = card.querySelector("img");

        image.addEventListener("error", () => {

            image.style.display = "none";

        });


        // EDIT PROPERTY

        card.querySelector(".edit-property-btn")
            .addEventListener("click", () => {

                editProperty(propertyDoc.id, property);

            });


        // DELETE PROPERTY

        card.querySelector(".delete-property-btn")
            .addEventListener("click", async () => {

                const confirmDelete = confirm(
                    "Are you sure you want to delete this property?"
                );

                if (!confirmDelete) return;

                try {

                    await deleteDoc(
                        doc(db, "properties", propertyDoc.id)
                    );

                    if (editingPropertyId === propertyDoc.id) {

                        resetPropertyForm();

                    }

                    await loadProperties();

                } catch (error) {

                    console.error("Delete error:", error);

                    alert("Unable to delete property.");

                }

            });


        ownerPropertyList.appendChild(card);

    });


    totalProperties.textContent = count;

}
// ===============================
// EDIT PROPERTY
// ===============================

function editProperty(propertyID, property) {

    editingPropertyId = propertyID;

    existingImageURLs = [...(property.imageURLs || [])];

    newImageFiles = [];


    // FILL FORM

    document.getElementById("propertyTitle").value =
        property.title || "";

    document.getElementById("propertyType").value =
        property.type || "";

    document.getElementById("propertyCity").value =
        property.city || "";

    document.getElementById("propertyAddress").value =
        property.address || "";

    document.getElementById("propertyRent").value =
        property.rent || "";

    document.getElementById("availableRooms").value =
        property.rooms || "";

    document.getElementById("genderPreference").value =
        property.gender || "";

    document.getElementById("furnishing").value =
        property.furnishing || "";

    document.getElementById("propertyDescription").value =
        property.description || "";


    // DISPLAY IMAGES

    renderImages();


    // CHANGE FORM UI

    propertyFormHeading.textContent = "Edit Property";

    propertySubmitBtn.textContent = "Update Property";

    cancelEditBtn.style.display = "inline-block";


    propertyMessage.textContent =
        "Editing: " + (property.title || "Property");

    propertyMessage.style.color = "blue";


    // SCROLL TO FORM

    propertyForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}



// ===============================
// CANCEL EDIT
// ===============================

cancelEditBtn.addEventListener("click", () => {

    resetPropertyForm();

});



// ===============================
// RESET FORM
// ===============================

function resetPropertyForm() {

    propertyForm.reset();

    editingPropertyId = null;

    existingImageURLs = [];

    newImageFiles = [];


    if (existingImagesContainer) {
        existingImagesContainer.innerHTML = "";
    }


    propertyFormHeading.textContent = "Add a Property";

    propertySubmitBtn.textContent = "Add Property";

    cancelEditBtn.style.display = "none";


    propertyMessage.textContent = "";

}



// ===============================
// LOAD ENQUIRIES
// ===============================

async function loadEnquiries() {

    ownerEnquiryList.innerHTML =
        "<p>Loading enquiries...</p>";

    try {

        const enquiryQuery = query(
            collection(db, "enquiries"),
            where("ownerID", "==", currentOwner.uid)
        );

        const snapshot = await getDocs(enquiryQuery);

        ownerEnquiryList.innerHTML = "";


        if (snapshot.empty) {

            ownerEnquiryList.innerHTML =
                "<p>No enquiries received yet.</p>";

            return;

        }


        snapshot.forEach((enquiryDoc) => {

            const enquiry = enquiryDoc.data();

            const card = document.createElement("div");

            card.className = "enquiry-card";


            card.innerHTML = `

                <div class="enquiry-card-content">

                    <h3>🏠 ${enquiry.propertyTitle || "Property"}</h3>

                    <p>
                        <strong>👤 Student:</strong>
                        ${enquiry.studentName || "Unknown"}
                    </p>

                    <p>
                        <strong>📧 Email:</strong>
                        ${enquiry.studentEmail || "Not available"}
                    </p>

                    <div class="enquiry-message-box">

                        <strong>💬 Student Message:</strong>

                        <p>${enquiry.message || "No message provided."}</p>

                    </div>

                    <p>

                        <strong>Status:</strong>

                        <span class="enquiry-status ${(
                            enquiry.status || "Pending"
                        ).toLowerCase()}">

                            ${enquiry.status || "Pending"}

                        </span>

                    </p>

                    <div class="enquiry-actions">

                        <button class="accept-enquiry-btn">
                            Accept
                        </button>

                        <button class="reject-enquiry-btn">
                            Reject
                        </button>

                    </div>

                </div>

            `;


            const acceptButton =
                card.querySelector(".accept-enquiry-btn");

            const rejectButton =
                card.querySelector(".reject-enquiry-btn");


            // ACCEPTED STATUS

            if (enquiry.status === "Accepted") {

                acceptButton.disabled = true;

                rejectButton.disabled = true;

                acceptButton.textContent = "Accepted";

            }


            // REJECTED STATUS

            if (enquiry.status === "Rejected") {

                acceptButton.disabled = true;

                rejectButton.disabled = true;

                rejectButton.textContent = "Rejected";

            }


            // ACCEPT

            acceptButton.addEventListener("click", async () => {

                if (
                    enquiry.status === "Accepted" ||
                    enquiry.status === "Rejected"
                ) {
                    return;
                }

                if (!confirm("Accept this student enquiry?")) return;

                try {

                    await updateDoc(
                        doc(db, "enquiries", enquiryDoc.id),
                        { status: "Accepted" }
                    );

                    await loadEnquiries();

                } catch (error) {

                    console.error("Accept error:", error);

                    alert("Unable to accept enquiry.");

                }

            });


            // REJECT

            rejectButton.addEventListener("click", async () => {

                if (
                    enquiry.status === "Accepted" ||
                    enquiry.status === "Rejected"
                ) {
                    return;
                }

                if (!confirm("Reject this student enquiry?")) return;

                try {

                    await updateDoc(
                        doc(db, "enquiries", enquiryDoc.id),
                        { status: "Rejected" }
                    );

                    await loadEnquiries();

                } catch (error) {

                    console.error("Reject error:", error);

                    alert("Unable to reject enquiry.");

                }

            });


            ownerEnquiryList.appendChild(card);

        });

    } catch (error) {

        console.error("Enquiries loading error:", error);

        ownerEnquiryList.innerHTML =
            "<p>Unable to load enquiries.</p>";

    }

}
// ===============================
// OWNER PROFILE MANAGEMENT
// ===============================

// OPEN PROFILE MODAL

openProfileBtn.addEventListener("click", async () => {

    if (!ownerUserDocId) {
        profileMessage.textContent = "Profile not found.";
        return;
    }

    try {

        const userQuery = query(
            collection(db, "users"),
            where("uid", "==", currentOwner.uid)
        );

        const userSnapshot = await getDocs(userQuery);

        if (!userSnapshot.empty) {

            const userData = userSnapshot.docs[0].data();

            profileFullName.value = userData.fullName || "";
            profilePhone.value = userData.phone || "";

        }

        profileMessage.textContent = "";

        profileModal.style.display = "flex";

    } catch (error) {

        console.error("Profile loading error:", error);

        profileMessage.textContent = "Unable to load profile.";

    }

});


// CLOSE PROFILE MODAL

closeProfileBtn.addEventListener("click", () => {

    profileModal.style.display = "none";

});


// CLOSE WHEN CLICKING OUTSIDE MODAL

profileModal.addEventListener("click", (event) => {

    if (event.target === profileModal) {
        profileModal.style.display = "none";
    }

});


// SAVE PROFILE

profileForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    profileMessage.textContent = "Saving profile...";
    profileMessage.style.color = "blue";

    saveProfileBtn.disabled = true;

    try {

        const fullName = profileFullName.value.trim();
        const phone = profilePhone.value.trim();

        if (!fullName) {

            profileMessage.textContent = "Name cannot be empty.";
            profileMessage.style.color = "red";

            return;

        }

        await updateDoc(
            doc(db, "users", ownerUserDocId),
            {
                fullName: fullName,
                phone: phone
            }
        );

        // Update dashboard name immediately

        ownerName.textContent = fullName;
        welcomeOwner.textContent = fullName;

        profileMessage.textContent =
            "Profile updated successfully!";

        profileMessage.style.color = "green";

        setTimeout(() => {

            profileModal.style.display = "none";

        }, 1000);

    } catch (error) {

        console.error("Profile update error:", error);

        profileMessage.textContent =
            "Unable to update profile.";

        profileMessage.style.color = "red";

    } finally {

        saveProfileBtn.disabled = false;

    }

});



// ===============================
// LOGOUT
// ===============================

logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

        window.location.href = "login.html";

    } catch (error) {

        console.error("Logout error:", error);

        alert("Unable to logout.");

    }

});