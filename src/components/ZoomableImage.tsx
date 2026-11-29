import { useEffect, useRef } from "react";
import { Animated, PanResponder, Pressable, View } from "react-native";

type Props = {
	uri: string;
	width: number;
	height: number;
	/** A single tap (after the time a second tap would need). */
	onTap: () => void;
	/** The picture was dragged away: 1 = towards the next one, -1 = the previous. */
	onSwipe: (direction: 1 | -1) => void;
	hasPrev: boolean;
	hasNext: boolean;
};

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const DOUBLE_TAP_MS = 280;

const clamp = (v: number, lo: number, hi: number) =>
	Math.min(hi, Math.max(lo, v));

/**
 * A picture that can be pinched, dragged around while zoomed, zoomed with a
 * double tap, and flicked sideways (while not zoomed) to go to the next one.
 * Made with RN's own gestures, so no extra libraries are needed.
 */
export default function ZoomableImage(props: Props) {
	const { uri, width, height } = props;
	const latest = useRef(props);
	latest.current = props;

	const scale = useRef(new Animated.Value(1)).current;
	const tx = useRef(new Animated.Value(0)).current; // pan while zoomed
	const ty = useRef(new Animated.Value(0)).current;
	const sx = useRef(new Animated.Value(0)).current; // sideways drag while not zoomed

	// The same numbers as plain values, for the maths.
	const cur = useRef({ scale: 1, x: 0, y: 0, swipe: 0 });
	const touch = useRef({
		lastDx: 0,
		lastDy: 0,
		pinching: false,
		startDist: 1,
		startScale: 1,
	});
	const lastTap = useRef(0);
	const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(
		() => () => {
			if (tapTimer.current) clearTimeout(tapTimer.current);
		},
		[],
	);

	const set = (sc: number, x: number, y: number) => {
		const { width: w, height: h } = latest.current;
		const maxX = Math.max(0, (w * sc - w) / 2);
		const maxY = Math.max(0, (h * sc - h) / 2);
		cur.current.scale = sc;
		cur.current.x = clamp(x, -maxX, maxX);
		cur.current.y = clamp(y, -maxY, maxY);
		scale.setValue(sc);
		tx.setValue(cur.current.x);
		ty.setValue(cur.current.y);
	};

	const animateTo = (sc: number, x: number, y: number) => {
		cur.current.scale = sc;
		cur.current.x = x;
		cur.current.y = y;
		const to = (v: Animated.Value, n: number) =>
			Animated.timing(v, {
				toValue: n,
				duration: 180,
				useNativeDriver: false,
			});
		Animated.parallel([to(scale, sc), to(tx, x), to(ty, y)]).start();
	};

	const settle = (vx: number) => {
		if (cur.current.scale < 1.05 && cur.current.scale !== 1)
			animateTo(1, 0, 0);
		const drag = cur.current.swipe;
		if (drag === 0) return;
		const { width: w, hasPrev, hasNext, onSwipe } = latest.current;
		const direction: 1 | -1 = drag < 0 ? 1 : -1;
		const possible = direction === 1 ? hasNext : hasPrev;
		const far = Math.abs(drag) > w * 0.22 || Math.abs(vx) > 0.5;
		if (possible && far) {
			Animated.timing(sx, {
				toValue: -direction * w,
				duration: 140,
				useNativeDriver: false,
			}).start(() => onSwipe(direction));
		} else {
			cur.current.swipe = 0;
			Animated.spring(sx, { toValue: 0, useNativeDriver: false }).start();
		}
	};

	const pan = useRef(
		PanResponder.create({
			onStartShouldSetPanResponder: () => false,
			onMoveShouldSetPanResponder: (e, st) => {
				if (e.nativeEvent.touches.length >= 2) return true;
				if (cur.current.scale > 1.02)
					return Math.abs(st.dx) + Math.abs(st.dy) > 4;
				return (
					Math.abs(st.dx) > 12 &&
					Math.abs(st.dx) > Math.abs(st.dy) * 1.5
				);
			},
			onPanResponderTerminationRequest: () => false,
			onPanResponderGrant: () => {
				touch.current.lastDx = 0;
				touch.current.lastDy = 0;
				touch.current.pinching = false;
			},
			onPanResponderMove: (e, st) => {
				const touches = e.nativeEvent.touches;
				const ddx = st.dx - touch.current.lastDx;
				const ddy = st.dy - touch.current.lastDy;
				touch.current.lastDx = st.dx;
				touch.current.lastDy = st.dy;

				if (touches.length >= 2) {
					const d = Math.hypot(
						touches[0].pageX - touches[1].pageX,
						touches[0].pageY - touches[1].pageY,
					);
					if (!touch.current.pinching) {
						touch.current.pinching = true;
						touch.current.startDist = Math.max(1, d);
						touch.current.startScale = cur.current.scale;
					}
					const next = clamp(
						(touch.current.startScale * d) /
							touch.current.startDist,
						1,
						MAX_SCALE,
					);
					set(next, cur.current.x, cur.current.y);
					return;
				}
				touch.current.pinching = false;
				if (cur.current.scale > 1.02) {
					set(
						cur.current.scale,
						cur.current.x + ddx,
						cur.current.y + ddy,
					);
				} else {
					cur.current.swipe += ddx;
					sx.setValue(cur.current.swipe);
				}
			},
			onPanResponderRelease: (_e, st) => settle(st.vx),
			onPanResponderTerminate: (_e, st) => settle(st.vx),
		}),
	).current;

	const onPress = () => {
		const now = Date.now();
		if (now - lastTap.current < DOUBLE_TAP_MS) {
			lastTap.current = 0;
			if (tapTimer.current) clearTimeout(tapTimer.current);
			if (cur.current.scale > 1.02) animateTo(1, 0, 0);
			else animateTo(DOUBLE_TAP_SCALE, 0, 0);
			return;
		}
		lastTap.current = now;
		if (tapTimer.current) clearTimeout(tapTimer.current);
		tapTimer.current = setTimeout(() => {
			lastTap.current = 0;
			latest.current.onTap();
		}, DOUBLE_TAP_MS);
	};

	return (
		<View
			{...pan.panHandlers}
			style={{ width, height, overflow: "hidden" }}
		>
			<Pressable onPress={onPress} style={{ width, height }}>
				<Animated.Image
					source={{ uri }}
					resizeMode="contain"
					style={{
						width,
						height,
						transform: [
							{ translateX: Animated.add(tx, sx) },
							{ translateY: ty },
							{ scale },
						],
					}}
				/>
			</Pressable>
		</View>
	);
}
