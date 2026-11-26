# UniExpress React Native Style Guide

Use this guide when writing or reviewing code in `frontend/`. It adapts the doctor’s React Native examples to UniExpress, a campus delivery app built with JavaScript, Expo, React Navigation, and the approved PocketBase backend.

The goal is code you can read from top to bottom and explain during the coursework demo. Use familiar lecture patterns for components, layout, controls, and lists. For requirements and implementation scope, follow the [project brief](docs/Project_CampusGo_Campus_Delivery.pdf), [technology stack](docs/TECH_STACK.md), [architecture](docs/ARCHITECTURE.md), and [development plan](docs/DEVELOPMENT_PLAN.md). The lecture apps illustrate writing style. UniExpress uses its own screens, routes, and data.

## Project and component structure

- Start at [frontend/index.js](frontend/index.js), which registers [App.js](frontend/App.js) with Expo. `App.js` uses a named default function and assembles the existing providers and navigation.
- Keep full screens in `frontend/src/screens/`, reusable UI in `frontend/src/components/`, and navigators in `frontend/src/navigation/`. Group files by the existing feature folders.
- Use a named PascalCase arrow component with a separate default export for screens and reusable UI. Destructure the props a component needs, including `navigation` and `route` on screens. Keep screen and component filenames in PascalCase and use camelCase for hooks, service functions, and handlers.
- Use two-space indentation, double quotes, semicolons, and trailing commas in multiline objects. Wrap multiline JSX in parentheses and put props on separate lines when they wrap. Follow nearby import conventions, keeping explicit `.js` extensions where the Node test scripts depend on them.
- Put imports and fixed field definitions or navigator declarations first. In the component, keep Hooks and state together, then make derived values and named handlers easy to find before the JSX. Keep a one-step callback close to the control. Use a named handler when an action has multiple steps.
- Extract a reusable card or a substantial screen section when it improves readability. Keep small markup and state close to their owning screen.

## Layout, controls, and lists

- Build layouts with React Native primitives. Use `View` for groups, `Text` for labels and values, and `Image` with dimensions and the existing placeholder for missing catalog images. Use `flex: 1` where the screen needs to fill available space and `flexDirection: "row"` for rows.
- Keep static styles in a named `StyleSheet.create` at the bottom of the file. Use names that describe the element, such as `card`, `sectionTitle`, and `formContainer`. Write each property on its own line. Use the shared theme and compose base styles with small state- or layout-dependent overrides.
- Work with the safe-area provider and navigator already in `App.js`. Use safe-area insets or `SafeAreaView` where the particular screen needs them. Keep existing keyboard handling, accessible labels, and disabled states when reworking form markup.
- Use controlled inputs and local state for forms, search, filter selection, modals, and other UI. Use `secureTextEntry` for passwords. Reuse the app’s form controls and actions where they fit. Use `Pressable` for cards and other controls with custom pressed styles.
- Use `FlatList` for displayed data lists, including stores, grouped products, saved locations, and later cart and history rows. Pass records via `data`, use a stable database ID or row key in `keyExtractor`, and keep `renderItem` focused on rendering the row or calling an existing card. Use `ScrollView` for fixed form content or mixed sections.
- Keep loading, empty, and error states visible and make retry actions easy to find. Clean up timers, listeners, and subscriptions when their screen or hook stops using them.

## Navigation and data

- Follow the doctor’s JSX navigation style inside the existing auth stack, main stack, and bottom tabs. Keep one `NavigationContainer` and let `RootNavigator` switch between the signed-out and signed-in flows. Use existing route names and the shared back control for nested screens. Page headings belong in screen content.
- Pass record IDs such as `storeId` and `productId` through route params, then fetch details through a service. Keep passwords, authentication tokens, and wallet data out of navigation state. Authentication belongs in `AuthContext`.
- Only `frontend/src/services/` uses the official PocketBase SDK. Screens call services through plain functions, hooks, or context. Reuse the shared client and the existing data and error handling instead of adding a second data layer.
- Use live PocketBase data for the campus catalog and user records. Lecture arrays are useful for studying list markup. UniExpress demo records belong in the backend seed data and are read through the existing services.

## Coursework objectives

Work on the phase described in the [development plan](docs/DEVELOPMENT_PLAN.md). These are the end goals for the app across phases:

- Let students and staff sign in with a university account, manage their profiles and saved locations, and browse the four campus services. Show store status and candidate delivery windows in `Asia/Beirut` time.
- Keep a one-store cart in memory with the planned `CartContext`. Respect current stock and require confirmation before replacing a cart for a different store. Printing uses a simulated document name and a price estimate based on the approved policy.
- At checkout, validate building, room, class-break slot, and simulated wallet or cash payment. Use integer cents for money and label frontend totals as estimates. Trusted PocketBase logic owns final prices, eligibility, wallet changes, and order status.
- Support simulated tracking, order history and reorder, and ratings in their planned phases. Follow the architecture for owner-only data and trusted server operations.

## Examples to follow

| Pattern | UniExpress example |
| --- | --- |
| Entry point, providers, and navigation | [App.js](frontend/App.js), [RootNavigator.js](frontend/src/navigation/RootNavigator.js), [MainStackNavigator.js](frontend/src/navigation/MainStackNavigator.js) |
| Controlled form and named actions | [LoginScreen.js](frontend/src/screens/auth/LoginScreen.js), [FormScreen.js](frontend/src/components/common/FormScreen.js) |
| List keys and ID-based navigation | [HomeScreen.js](frontend/src/screens/home/HomeScreen.js), [StoreScreen.js](frontend/src/screens/store/StoreScreen.js) |
| Props, pressed state, and local styles | [ProductCard.js](frontend/src/components/products/ProductCard.js), [OpenClosedBadge.js](frontend/src/components/stores/OpenClosedBadge.js) |

This excerpt from `HomeScreen` shows how the lecture’s list and card pattern reads in UniExpress:

```jsx
<FlatList
  data={visible}
  keyExtractor={(store) => store.id}
  renderItem={({ item }) => (
    <StoreCard
      store={item}
      status={statusFor(item)}
      onPress={() => navigation.navigate("Store", { storeId: item.id })}
    />
  )}
/>
```

The original lecture examples are optional reading at `../React Native/react-native-code/` relative to the UniExpress repository root. Start with `first-react-native-app` for props, `flexbox` for layout, `react-native-built-in-components` for controls, `react-native-flatlist` for list and card structure, and `react-native-navigations` for stack and tab JSX.

When handing off a frontend change, check the affected flow from the existing entry point, including navigation, controls, list keys, and relevant loading and error states. Run the available checks for the change and record what still needs an Expo Go test.
