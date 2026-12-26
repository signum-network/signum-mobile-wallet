interface Props {
    path: string;
    initial: boolean
}

// see https://docs.expo.dev/router/advanced/native-intent/
export const redirectSystemPath = ({path, initial}: Props) => {
    // DeepLinkInitializer handles SRC22 URLs. Only cold starts need a root route.
    if(path.startsWith('signum://v1')) {
        return initial ? "/" : "";
    }
    return path;
};
