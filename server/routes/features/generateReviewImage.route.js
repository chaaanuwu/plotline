import { Router } from "express";

import authorize from "../../middlewares/auth.middleware.js";
import { shareReviewImage, shareReviewImageMobile } from "../../controllers/features/generateReviewImage.controller.js";

const shareRouter = Router();

shareRouter.get('/reviews/:reviewId/share', authorize, shareReviewImage);

shareRouter.get('/reviews/:reviewId/mobile/share', authorize, shareReviewImageMobile);

export default shareRouter;