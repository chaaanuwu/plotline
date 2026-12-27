import Review from '../models/review.model.js';
import History from '../models/history.model.js';

export const getAllUserReviews = async (req, res) => {
    try {
        const userId = req.params.userId || req.query.userId || req.user.userId;

        const reviews = await Review.find({ userId })
            .populate("userId", "firstName lastName pfp")
            .populate(
                "movieId",
                "_id title posterPath backdropPath releaseDate genreNames"
            );

        if (!reviews || reviews.length === 0) {
            return res.status(200).json({
                success: true,
                reviews: []
            });
        }

        res.status(200).json({
            success: true,
            reviews
        });

    } catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({
            success: false,
            error: "Server error"
        });
    }
};

export const getFilmReview = async (req, res) => {
    try {
        const userId = req.user.userId;
        const movieId = req.params;

        const review = Review.findOne({ userId, movieId })
            .populate('movieId', 'title posterPath releaseDate rating');

        if (!review) {
            res.status(200).json({
                success: true,
                review: null
            });
        }

        res.status(200).json({
            success: true,
            review
        });

    } catch (error) {
        console.error("Get film review error: ", error);
        res.status(500).json({
            success: false,
            error: "Server error"
        });
    }
};

export const addFilmReview = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { movieId } = req.params;
        const { review } = req.body;

        const watchedMovie = await History.findOne({ userId, movieId });

        if (!watchedMovie) {
            return res.status(409).json({
                success: false,
                error: "You haven't watched this movie yet"
            });
        }

        const existingReview = await Review.findOne({ userId, movieId });

        if (existingReview) {
            return res.status(409).json({
                success: false,
                error: "You already reviewed this movie"
            });
        }

        const movieReview = await Review.create({
            userId,
            movieId,
            review
        });

        res.status(201).json({
            success: true,
            movieReview
        });

    } catch (error) {
        console.error("Add film review error: ", error);
        res.status(500).json({
            success: false,
            error: "Server error"
        });
    }
};

export const updateFilmReview = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { movieId } = req.params;
        const { review } = req.body;

        const updatedReview = await Review.findOneAndUpdate(
            { userId, movieId },
            { review },
            { new: true, runValidators: true }
        );

        if (!updatedReview) {
            return res.status(409).json({
                success: false,
                error: "You haven't reviewed this movie yet"
            });
        }

        let message = "Review updated";

        res.status(200).json({
            success: true,
            message,
            updatedReview
        });

    } catch (error) {
        console.error("Update film review error: ", error);
        res.status(500).json({
            success: false,
            error: "Server error"
        });
    }
};

export const deleteFilmReview = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const userId = req.user.userId;
        const { movieId } = req.params;

        await session.withTransaction(async () => {
            const deletedReview = await Review.findOneAndDelete(
                { userId, movieId },
                { session }
            );

            if (!deletedReview) {
                return;
            }

            await ReviewComment.deleteMany(
                { reviewId: deletedReview.reviewId },
                { session }
            );

            res.status(200).json({
                success: true,
                message: "Review deleted successfully",
                data: deletedReview
            });
        });

        if (!res.headersSent) {
            return res.status(200).json({
                success: true,
                review: null
            });
        }

    } catch (error) {
        console.error("Delete review error:", error);

        return res.status(500).json({
            success: false,
            error: "Server error"
        });
    } finally {
        await session.endSession();
    }
};

export const getAllFilmReviews = async (req, res) => {
    try {
        const { movieId } = req.params;

        const movieReviews = await Review.find({ movieId })
            .populate("userId", "firstName lastName pfp")
            .populate(
                "movieId",
                "_id title posterPath backdropPath releaseDate genreNames"
            )
            .sort({ createdAt: -1 });

        if (!movieReviews || movieReviews.length === 0) {
            return res.status(200).json({
                success: true,
                movieReviews: []
            });
        }

        res.status(200).json({
            success: true,
            movieReviews
        });

    } catch (error) {
        console.error("Get all film reviews error: ", error);
        res.status(500).json({
            success: false,
            error: "Server error"
        });
    }
};

export const likeReview = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { reviewId } = req.params;

        const review = await Review.findById(reviewId);

        if (!review) {
            return res.status(404).json({
                success: false,
                error: "Review not found"
            });
        }

        // Ensure likes is always an array
        if (!Array.isArray(review.likedBy)) {
            review.likedBy = [];
        }

        const alreadyLiked = review.likedBy.includes(userId);

        if (alreadyLiked) {
            review.likedBy.pull(userId);
        } else {
            review.likedBy.push(userId);
        }

        await review.save();

        res.status(200).json({
            success: true,
            message: alreadyLiked
                ? "Review like removed successfully"
                : "Review liked successfully",
            data: review
        });

    } catch (error) {
        console.error("Like review error: ", error);
        res.status(500).json({
            success: false,
            error: "Server error"
        });
    }
};