import { useEffect, useRef, useState } from "react";
import { Alert, FlatList, Text, View } from "react-native";

import FormScreen, { Action } from "../../components/common/FormScreen";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import * as delivery from "../../services/deliveryService";

const locationFields = [
  { key: "label", label: "Label", maxLength: 80 },
  { key: "room", label: "Room number", maxLength: 32 },
];

const emptyLocation = { label: "", room: "", building: "" };

const SavedLocationsScreen = () => {
  const { styles } = useStyles();
  const [locations, setLocations] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [values, setValues] = useState(emptyLocation);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const inFlight = useRef(false);

  async function run(action) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error) {
      if (mounted.current) setError(error.message);
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  async function load() {
    const [saved, available] = await Promise.all([
      delivery.getSavedLocations(),
      delivery.getBuildings(),
    ]);
    if (mounted.current) {
      setLocations(saved);
      setBuildings(available);
    }
  }

  useEffect(() => {
    mounted.current = true;
    run(load);
    return () => {
      mounted.current = false;
    };
  }, []);

  function reset() {
    setEditing(null);
    setValues(emptyLocation);
  }

  const handleChange = (key, value) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const handleEdit = ({ id, label, room, building }) => {
    setEditing(id);
    setValues({ label, room, building });
  };

  async function save() {
    await delivery.saveLocation(values, editing);
    if (mounted.current) reset();
    await load();
  }

  function confirmDelete(item) {
    const deleteLocation = async () => {
      await delivery.deleteLocation(item.id);
      if (mounted.current && editing === item.id) reset();
      await load();
    };

    Alert.alert("Delete location?", item.label, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => run(deleteLocation),
      },
    ]);
  }

  return (
    <FormScreen
      title="Saved Delivery Locations"
      fields={locationFields}
      values={values}
      busy={busy}
      error={error}
      message={busy ? "Loading / saving..." : ""}
      onChange={handleChange}
    >
      <Text style={styles.buildingLabel}>Choose a building</Text>
      <FlatList
        horizontal
        data={buildings}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          !busy && <Text style={styles.detail}>No available buildings.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.buildingChoice}>
            <Action
              disabled={busy}
              title={
                item.code + (item.id === values.building ? " (selected)" : "")
              }
              onPress={() => handleChange("building", item.id)}
            />
          </View>
        )}
      />
      <Action
        title={editing ? "Save Changes" : "Add Location"}
        disabled={busy}
        onPress={() => run(save)}
      />
      {!!editing && (
        <Action title="Cancel Editing" disabled={busy} onPress={reset} />
      )}
      {!!error && (
        <Action
          variant="secondary"
          title="Retry loading locations"
          disabled={busy}
          onPress={() => run(load)}
        />
      )}
      <FlatList
        data={locations}
        scrollEnabled={false}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.detail}>
            {busy ? "Loading locations..." : "No saved locations yet."}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.locationCard}>
            <Text style={styles.detail}>
              {item.label} / {item.expand?.building?.code || "Building"} / Room{" "}
              {item.room}
            </Text>
            <Action
              variant="secondary"
              title={"Edit " + item.label}
              disabled={busy}
              onPress={() => handleEdit(item)}
            />
            <Action
              variant="text"
              title={"Delete " + item.label}
              disabled={busy}
              onPress={() => confirmDelete(item)}
            />
          </View>
        )}
      />
    </FormScreen>
  );
};

export default SavedLocationsScreen;

const useStyles = createThemedStyles((colors) => ({
  buildingLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  buildingChoice: {
    marginRight: 12,
  },
  detail: {
    color: colors.text,
  },
  locationCard: {
    padding: 16,
    marginVertical: 8,
    gap: 8,
    backgroundColor: colors.pale,
    borderRadius: 8,
  },
}));
