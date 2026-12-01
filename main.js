import { supabase } from "./supabase.js";
const videoGallery = document.getElementById("video-gallery");
const videos = [
    { src: `${import.meta.env.BASE_URL}v1.mp4`, title: "Cinematic Film 01" },
    { src: `${import.meta.env.BASE_URL}v2.mp4`, title: "Cinematic Film 02" },
    { src: `${import.meta.env.BASE_URL}v3.mp4`, title: "Cinematic Film 03" },
    { src: `${import.meta.env.BASE_URL}v4.mp4`, title: "Cinematic Film 04" }
];
if (videoGallery) {
    videoGallery.className = "video-grid";

    videos.forEach((video) => {
        const card = document.createElement("article");
        card.className = "video-card";

        const player = document.createElement("video");
        player.src = video.src;
        player.controls = true;
        player.preload = "metadata";
        player.playsInline = true;

        const heading = document.createElement("h3");
        heading.textContent = video.title;

        card.append(player, heading);
        videoGallery.appendChild(card);
    });
}

// Reveal animations
const revealItems = document.querySelectorAll(
    ".section, .hero-content, .hero-image"
);

revealItems.forEach((item) => {
    item.classList.add("reveal");
});

const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

revealItems.forEach((item) => observer.observe(item));

async function loadPortfolio() {
    const gallery = document.getElementById("portfolio-gallery");
    if (!gallery) return;

    const buttons = document.querySelectorAll(".filter-btn");
    let selectedCategory = "all";
    let portfolioItems = [];

    gallery.textContent = "Loading photographs...";

    const { data, error } = await supabase.storage
        .from("sb-photography-media")
        .list("", {
            limit: 100,
            sortBy: { column: "created_at", order: "desc" }
        });

    if (error) {
        gallery.textContent = "Unable to load portfolio: " + error.message;
        return;
    }

    portfolioItems = (data || [])
        .filter(file => file.metadata && file.metadata.mimetype)
        .map(file => {
            const parts = file.name.split("__");
            const category = parts.length > 1 ? parts[0] : "uncategorized";

            return {
                file,
                category
            };
        })
        .filter(item =>
            item.file.metadata.mimetype.startsWith("image/") ||
            item.file.metadata.mimetype.startsWith("video/")
        );

    function renderGallery() {
        gallery.replaceChildren();

        const filteredItems = portfolioItems.filter(item =>
            selectedCategory === "all" ||
            item.category === selectedCategory
        );

        if (filteredItems.length === 0) {
            gallery.textContent = "No photographs in this category yet.";
            return;
        }

        filteredItems.forEach(item => {
            const file = item.file;

            const { data: publicData } = supabase.storage
                .from("sb-photography-media")
                .getPublicUrl(file.name);

            const card = document.createElement("div");
            card.className = "portfolio-item";

            const isVideo = file.metadata.mimetype.startsWith("video/");
            const media = document.createElement(isVideo ? "video" : "img");

            media.src = publicData.publicUrl;
            media.alt = file.name;
            media.loading = "lazy";

            if (isVideo) {
                media.controls = true;
                media.preload = "metadata";
            }

            card.appendChild(media);
            gallery.appendChild(card);
        });
    }

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            selectedCategory = button.dataset.category;

            buttons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");

            renderGallery();
        });
    });

    renderGallery();

}
loadPortfolio();

// CLIENT REVIEWS SYSTEM

const reviewForm = document.getElementById("review-form");
const reviewsList = document.getElementById("reviews-list");
const reviewMessage = document.getElementById("review-message");

async function loadReviews() {
    if (!reviewsList) return;

    reviewsList.textContent = "Loading client reviews...";

    const { data, error } = await supabase
        .from("client_reviews")
        .select("client_name, rating, review, created_at")
        .eq("approved", true)
        .order("created_at", { ascending: false });

    if (error) {
        reviewsList.textContent = "Unable to load reviews.";
        console.error("Review loading error:", error);
        return;
    }

    reviewsList.replaceChildren();

    if (!data || data.length === 0) {
        reviewsList.textContent = "Be the first to share your experience!";
        return;
    }

    data.forEach(item => {
        const card = document.createElement("article");
        card.className = "review-card";

        const name = document.createElement("h3");
        name.textContent = item.client_name;

        const stars = document.createElement("div");
        stars.className = "review-stars";
        stars.textContent = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);

        const feedback = document.createElement("p");
        feedback.textContent = item.review;

        card.append(name, stars, feedback);
        reviewsList.appendChild(card);
    });
}

if (reviewForm) {
    reviewForm.addEventListener("submit", async(event) => {
        event.preventDefault();

        const clientName = document.getElementById("client-name").value.trim();
        const rating = Number(document.getElementById("client-rating").value);
        const review = document.getElementById("client-review").value.trim();

        reviewMessage.textContent = "Submitting review...";

        const { error } = await supabase
            .from("client_reviews")
            .insert([{
                client_name: clientName,
                rating: rating,
                review: review
            }]);

        if (error) {
            reviewMessage.textContent = "Unable to submit review. Please try again.";
            console.error("Review submission error:", error);
            return;
        }

        reviewMessage.textContent = "Thank you! Your review is submitted for approval.";
        reviewForm.reset();
    });
}

loadReviews();