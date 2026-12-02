import { Component, type ErrorInfo, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * The last safety net: if a screen fails while drawing or starting, show what
 * went wrong (with a way to try again) instead of closing the app without a word.
 * It uses no theme or translations on purpose, since either of those could be what failed.
 */
export default class ErrorBoundary extends Component<Props, State> {
	state: State = { error: null };

	static getDerivedStateFromError(error: Error): State {
		return { error };
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error("The app hit an error:", error, info.componentStack);
	}

	render() {
		const { error } = this.state;
		if (!error) return this.props.children;
		return (
			<View
				style={{
					flex: 1,
					backgroundColor: "#121212",
					padding: 24,
					paddingTop: 64,
				}}
			>
				<Text
					style={{ color: "#fff", fontSize: 20, fontWeight: "800" }}
				>
					Something went wrong
				</Text>
				<Text style={{ color: "#bbb", marginTop: 8, fontSize: 14 }}>
					The app hit an error. This is what it was:
				</Text>
				<ScrollView
					style={{ marginTop: 16, flexGrow: 0, maxHeight: 320 }}
				>
					<Text selectable style={{ color: "#ff8a80", fontSize: 13 }}>
						{String(error.message || error)}
						{error.stack ? `\n\n${error.stack.slice(0, 1200)}` : ""}
					</Text>
				</ScrollView>
				<Pressable
					accessibilityRole="button"
					onPress={() => this.setState({ error: null })}
					style={{
						alignSelf: "flex-start",
						marginTop: 24,
						backgroundColor: "#fff",
						paddingHorizontal: 20,
						paddingVertical: 10,
						borderRadius: 20,
					}}
				>
					<Text style={{ color: "#000", fontWeight: "700" }}>
						Try again
					</Text>
				</Pressable>
			</View>
		);
	}
}
