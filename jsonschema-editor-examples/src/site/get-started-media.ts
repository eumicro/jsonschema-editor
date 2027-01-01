import type { GetStartedSlideId } from "./i18n/get-started-audiences";
import devsCoding from "./media/get-started/devs-coding.jpg";
import devsReview from "./media/get-started/devs-review.jpg";
import ownersEditor from "./media/get-started/owners-editor.jpg";
import ownersReview from "./media/get-started/owners-review.jpg";
import usersLaptop from "./media/get-started/users-laptop.jpg";
import usersTablet from "./media/get-started/users-tablet.jpg";

export const getStartedSlideImages: Record<GetStartedSlideId, string> = {
  "devs-coding": devsCoding,
  "devs-review": devsReview,
  "users-laptop": usersLaptop,
  "users-tablet": usersTablet,
  "owners-editor": ownersEditor,
  "owners-review": ownersReview,
};
