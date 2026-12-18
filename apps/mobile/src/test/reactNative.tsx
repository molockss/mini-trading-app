import type { ReactElement, ReactNode } from 'react';
import { Fragment, useEffect } from 'react';

export const LAYOUT_WIDTH = 320;

interface NativeProps {
    children?: ReactNode | ((state: { pressed: boolean }) => ReactNode);
    accessibilityRole?: string;
    accessibilityLabel?: string;
    accessibilityState?: { selected?: boolean; disabled?: boolean };
    onPress?: () => void;
    disabled?: boolean;
    style?: unknown;
    onLayout?: (event: { nativeEvent: { layout: { width: number; height: number } } }) => void;
}

function semantics({ accessibilityRole, accessibilityLabel, accessibilityState }: NativeProps) {
    return {
        role: accessibilityRole === 'header' ? 'heading' : accessibilityRole,
        'aria-label': accessibilityLabel,
        'aria-selected': accessibilityState?.selected
    };
}

function colorOf(style: unknown): string | undefined {
    if (Array.isArray(style)) {
        return style.map(colorOf).findLast((color) => color !== undefined);
    }
    if (typeof style === 'object' && style !== null && 'color' in style) {
        return String(style.color);
    }
    return undefined;
}

function content(children: NativeProps['children']): ReactNode {
    return typeof children === 'function' ? children({ pressed: false }) : children;
}

export function View(props: NativeProps) {
    const { onLayout } = props;
    useEffect(() => {
        onLayout?.({ nativeEvent: { layout: { width: LAYOUT_WIDTH, height: 0 } } });
    }, [onLayout]);
    return <div {...semantics(props)}>{content(props.children)}</div>;
}

export function Text(props: NativeProps) {
    return (
        <span {...semantics(props)} data-color={colorOf(props.style)}>
            {content(props.children)}
        </span>
    );
}

export function Pressable(props: NativeProps) {
    return (
        <div
            {...semantics({ accessibilityRole: 'button', ...props })}
            onClick={props.disabled ? undefined : props.onPress}
        >
            {content(props.children)}
        </div>
    );
}

export function ScrollView(props: NativeProps) {
    return <div>{content(props.children)}</div>;
}

interface ListProps<Item> {
    data: readonly Item[];
    renderItem: (info: { item: Item; index: number }) => ReactElement | null;
    keyExtractor: (item: Item) => string;
    ListHeaderComponent?: ReactElement;
    ListEmptyComponent?: ReactElement;
    ListFooterComponent?: ReactElement;
    onEndReached?: () => void;
}

export function FlatList<Item>(props: ListProps<Item>) {
    return (
        <div role="list">
            {props.ListHeaderComponent}
            {props.data.length === 0 && props.ListEmptyComponent}
            {props.data.map((item, index) => (
                <Fragment key={props.keyExtractor(item)}>
                    {props.renderItem({ item, index })}
                </Fragment>
            ))}
            {props.ListFooterComponent}
            <button aria-label="scroll to end" onClick={props.onEndReached} />
        </div>
    );
}

interface InputProps {
    value?: string;
    placeholder?: string;
    accessibilityLabel?: string;
    onChangeText?: (text: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}

export function TextInput(props: InputProps) {
    return (
        <input
            value={props.value ?? ''}
            placeholder={props.placeholder}
            aria-label={props.accessibilityLabel}
            onChange={(event) => props.onChangeText?.(event.target.value)}
            onFocus={props.onFocus}
            onBlur={props.onBlur}
        />
    );
}

interface SwitchProps {
    value?: boolean;
    accessibilityLabel?: string;
    onValueChange?: (next: boolean) => void;
}

export function Switch(props: SwitchProps) {
    return (
        <input
            type="checkbox"
            role="switch"
            aria-label={props.accessibilityLabel}
            checked={props.value ?? false}
            onChange={(event) => props.onValueChange?.(event.target.checked)}
        />
    );
}

export function Modal({ visible, children }: { visible?: boolean; children?: ReactNode }) {
    return visible ? <div role="dialog">{children}</div> : null;
}

export function RefreshControl() {
    return null;
}

export const StyleSheet = {
    create: <Styles,>(styles: Styles) => styles,
    flatten: <Style,>(style: Style) => style,
    hairlineWidth: 1,
    absoluteFill: {},
    absoluteFillObject: {}
};

export const Platform = { OS: 'ios' };

export function useColorScheme() {
    return 'light';
}

export function useWindowDimensions() {
    return { width: 390, height: 844, scale: 3, fontScale: 1 };
}

export const Appearance = { setColorScheme: () => undefined };
export const Alert = { alert: () => undefined };
export const Keyboard = { dismiss: () => undefined };
export const AppState = { addEventListener: () => ({ remove: () => undefined }) };
export const AccessibilityInfo = { isReduceMotionEnabled: async () => true };
export const PanResponder = { create: () => ({ panHandlers: {} }) };

const finished = { start: (done?: () => void) => done?.(), stop: () => undefined };

class AnimatedValue {
    setValue() {
        return undefined;
    }

    interpolate() {
        return this;
    }
}

export const Animated = {
    Value: AnimatedValue,
    View,
    Text,
    timing: () => finished,
    sequence: () => finished,
    parallel: () => finished,
    delay: () => finished
};

export const Easing = { out: (curve: unknown) => curve, cubic: (time: number) => time };
