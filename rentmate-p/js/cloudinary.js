const CLOUD_NAME = "lqfhp0cl";
const UPLOAD_PRESET = "rentmate-proj";

export async function uploadMultipleImages(files) {
    const imageURLs = [];

    for (const file of files) {
        const formData = new FormData();

        formData.append("file", file);
        formData.append("upload_preset", UPLOAD_PRESET);

        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
            {
                method: "POST",
                body: formData
            }
        );

        if (!response.ok) {
            throw new Error("Image upload failed");
        }

        const data = await response.json();
        imageURLs.push(data.secure_url);
    }

    return imageURLs;
}