import { useState } from "react";
import { Image, Text, View, StyleSheet } from "react-native";
import { colors } from "../../constants/theme";

const CatalogImage = ({
  uri,
  name,
  large = false,
  placeholderIcon = false,
}) => {
  const [failedUri, setFailedUri] = useState(null);
  const style = [styles.image, large && styles.large];
  return uri && failedUri !== uri ? (
    <Image
      source={{ uri }}
      accessibilityLabel={name}
      style={style}
      resizeMode="cover"
      onError={() => setFailedUri(uri)}
    />
  ) : (
    <View
      style={[style, styles.placeholder]}
      accessibilityLabel={`${name}, no image`}
    >
      {placeholderIcon ? (
        <View style={styles.picture}>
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

const styles = StyleSheet.create({
  image: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.pale,
  },
  large: {
    width: "100%",
    height: 200,
    borderRadius: 16,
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
});
