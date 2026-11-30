// BackEnd/src/config/limits.js
// Every number you may want to change later lives here.

module.exports = {
  MAX_PHOTOS: 10,          // photos per ad
  MAX_PHOTO_MB: 5,         // size limit for each photo
  MAX_TITLE_LENGTH: 70,
  MAX_DESCRIPTION_LENGTH: 4000,
  MIN_SIMILAR_ADS: 3,      // ads needed in a category before we suggest a price

  // false: new ads go live straight away (use this until the moderator panel exists)
  // true:  new ads wait as "pending" until a moderator approves them
  REQUIRE_MODERATION: false,

  DEFAULT_PAGE_SIZE: 12,   // ads returned by GET /ads when no limit is given
  MAX_PAGE_SIZE: 50,
};