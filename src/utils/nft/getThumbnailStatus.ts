interface Args {
    isLoading: boolean; // The metadata, which tells the image
    image: string | null;
    loadedImage: string | null;
    failedImage: string | null;
}

/**
 * A thumbnail counts as loading until it is there, or until it is clear that it won't come
 */
export function getThumbnailStatus({isLoading, image, loadedImage, failedImage}: Args) {
    if (isLoading) return "loading";
    if (!image) return "missing";
    if (loadedImage === image) return "loaded";
    return failedImage === image ? "missing" : "loading";
}
