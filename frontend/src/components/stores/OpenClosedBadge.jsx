import { Text } from "react-native";
import { createThemedStyles } from "../../hooks/useThemedStyles";

const OpenClosedBadge = ({ status }) => {
  const { styles } = useStyles();
  return (
    <Text style={[styles.badge, !status.isOpen && styles.closed]}>
      {status.label}
    </Text>
  );
};

export default OpenClosedBadge;

const useStyles = createThemedStyles((colors) => ({
  badge: {
    color: colors.primary,
    backgroundColor: colors.pale,
    fontWeight: "700",
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: "flex-start",
    overflow: "hidden",
  },
  closed: {
    color: colors.error,
    backgroundColor: colors.errorSurface,
  },
}));
