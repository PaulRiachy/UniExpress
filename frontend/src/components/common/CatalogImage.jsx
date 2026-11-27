import { useState } from "react";
import { Image, Text, View } from "react-native";
import { createThemedStyles } from "../../hooks/useThemedStyles";

const CatalogImage = ({
  uri,
  name,
  fallbackSource,
  large = false,
  placeholderIcon = false,
  style,
}) => {
  const { styles } = useStyles();
  const [failedUri, setFailedUri] = useState(null);
  const hasRemoteImage = Boolean(uri) && failedUri !== uri;
  const source = hasRemoteImage ? { uri } : fallbackSource;
  const imageStyle = [
    styles.surface,
    large ? styles.large : styles.thumbnail,
    style,
  ];
  return source ? (
    <Image
      source={source}
      accessibilityLabel={name}
      style={imageStyle}
      resizeMode={large ? "contain" : "cover"}
      onError={hasRemoteImage ? () => setFailedUri(uri) : undefined}
    />
  ) : (
    <View
      style={[imageStyle, styles.placeholder]}
      accessibilityLabel={`${name}, no image`}
    >
      {placeholderIcon ? (
        <View style={[styles.picture, large && styles.largePicture]}>
          <View style={styles.sun} />
          <View style={styles.hill} />
        </View>
      ) : (
        <Text style={[styles.letter, large && { fontSize: 48 }]}>
          {name?.charAt(0)?.toUpperCase() || "U"}
        </Text>
      )}
    </View>
  );
};

export default CatalogImage;

const useStyles = createThemedStyles((colors) => ({
  surface: {
    borderRadius: 12,
    backgroundColor: colors.pale,
  },
  thumbnail: {
    width: 64,
    height: 64,
  },
  large: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 18,
  },
  placeholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  letter: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: 28,
  },
  picture: {
    width: 28,
    height: 23,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: "hidden",
  },
  largePicture: {
    transform: [{ scale: 1.6 }],
  },
  sun: {
    position: "absolute",
    right: 4,
    top: 3,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  hill: {
    position: "absolute",
    left: 0,
    bottom: -9,
    width: 19,
    height: 19,
    backgroundColor: colors.primary,
    transform: [{ rotate: "45deg" }],
  },
}));
