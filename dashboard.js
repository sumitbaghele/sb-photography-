import { supabase } from "./supabase.js";

const message = document.getElementById("dashboard-message");
const uploadForm = document.getElementById("upload-form");
const uploadMessage = document.getElementById("upload-message");
const mediaList = document.getElementById("media-list");
const logoutButton = document.getElementById("logout-btn");

const BUCKET = "sb-photography-media";

async function checkLogin() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        window.location.href = "/admin.html";
        return false;
    }

    message.textContent = "Logged in as: " + data.session.user.email;
    return true;
}

async function loadMedia() {
    mediaList.textContent = "Loading media...";

    const { data, error } = await supabase.storage
        .from(BUCKET)
        .list("", {
            limit: 100,
            sortBy: { column: "created_at", order: "desc" }
        });

    if (error) {
        mediaList.textContent = "Error: " + error.message;
        return;
    }

    mediaList.replaceChildren();

    const files = (data || []).filter(file => file.name);

    if (files.length === 0) {
        mediaList.textContent = "No media uploaded yet.";
        return;
    }

    files.forEach(file => {
        const path = file.name;

        const { data: publicData } = supabase.storage
            .from(BUCKET)
            .getPublicUrl(path);

        const card = document.createElement("div");
        card.style.cssText =
            "padding:15px;margin:15px 0;border:1px solid #ddd;";

        const isVideo = file.metadata && file.metadata.mimetype ?
            file.metadata.mimetype.startsWith("video/") :
            false;

        const preview = document.createElement(isVideo ? "video" : "img");
        preview.src = publicData.publicUrl;
        preview.style.cssText =
            "width:100%;max-height:220px;object-fit:contain;";

        if (isVideo) {
            preview.controls = true;
        }

        const name = document.createElement("p");
        name.textContent = file.name;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "primary-btn";

        deleteButton.addEventListener("click", async() => {
            if (!confirm("Are you sure you want to delete this media?")) return;

            const { error } = await supabase.storage
                .from(BUCKET)
                .remove([path]);

            if (error) {
                alert(error.message);
                return;
            }

            await loadMedia();
        });

        card.append(preview, name, deleteButton);
        mediaList.appendChild(card);
    });
}

uploadForm.addEventListener("submit", async(event) => {
    event.preventDefault();

    const file = document.getElementById("media-file").files[0];
    const title = document.getElementById("media-title").value.trim();
    const category = document.getElementById("media-category").value;
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
        uploadMessage.textContent = "File size must be under 50 MB.";
        return;
    }

    uploadMessage.textContent = "Uploading...";

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${category}__${Date.now()}-${safeName}`;

    const { error } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
            contentType: file.type,
            upsert: false
        });

    if (error) {
        uploadMessage.textContent = "Upload failed: " + error.message;
        return;
    }

    uploadMessage.textContent = `"${title}" uploaded successfully!`;

    uploadForm.reset();
    await loadMedia();
});

logoutButton.addEventListener("click", async() => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        message.textContent = error.message;
        return;
    }

    window.location.href = "/admin.html";
});

const loggedIn = await checkLogin();

async function loadAdminReviews() {
    const list = document.getElementById("admin-reviews-list");
    if (!list) return;

    list.textContent = "Loading client reviews...";

    const { data, error } = await supabase
        .from("client_reviews")
        .select("id, client_name, rating, review, created_at, approved")
        .order("created_at", { ascending: false });

    if (error) {
        list.textContent = "Unable to load reviews: " + error.message;
        return;
    }

    list.replaceChildren();

    if (!data || data.length === 0) {
        list.textContent = "No client reviews yet.";
        return;
    }

    data.forEach(item => {
        const card = document.createElement("div");
        card.className = "review-card";

        const name = document.createElement("h3");
        name.textContent = item.client_name;

        const stars = document.createElement("p");
        stars.textContent = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);

        const feedback = document.createElement("p");
        feedback.textContent = item.review;

        const status = document.createElement("p");
        status.textContent = item.approved ? "Approved" : "Pending Approval";

        card.append(name, stars, feedback, status);

        if (!item.approved) {
            const approveButton = document.createElement("button");
            approveButton.textContent = "Approve Review";
            approveButton.className = "primary-btn";

            approveButton.addEventListener("click", async() => {
                approveButton.disabled = true;
                approveButton.textContent = "Approving...";

                const { error } = await supabase
                    .from("client_reviews")
                    .update({ approved: true })
                    .eq("id", item.id);

                if (error) {
                    alert("Approval failed: " + error.message);
                    approveButton.disabled = false;
                    approveButton.textContent = "Approve Review";
                    return;
                }

                await loadAdminReviews();
            });

            card.appendChild(approveButton);
        }

        list.appendChild(card);
    });
}

if (loggedIn) {
    await loadMedia();
    await loadAdminReviews();
}