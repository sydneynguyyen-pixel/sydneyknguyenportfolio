/* The music player was removed from the site. This stub stays so pages that still
   load the file don't 404, and it clears the old saved playback state. */
try { localStorage.removeItem('sydney_music_v1'); } catch (e) {}
