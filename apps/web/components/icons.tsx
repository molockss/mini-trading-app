import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            {...props}
        >
            {children}
        </svg>
    );
}

export function StarIcon({ filled, ...props }: IconProps & { filled?: boolean }) {
    return (
        <Icon fill={filled ? 'currentColor' : 'none'} {...props}>
            <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" />
        </Icon>
    );
}

export function HomeIcon(props: IconProps) {
    return (
        <Icon strokeWidth="2" {...props}>
            <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z" />
        </Icon>
    );
}

export function MarketsIcon(props: IconProps) {
    return (
        <Icon strokeWidth="2" {...props}>
            <path d="M4 17.5 9 12l3.5 3L20 7" />
            <path d="M15.5 7H20v4.5" />
        </Icon>
    );
}

export function ChevronBackIcon(props: IconProps) {
    return (
        <Icon strokeWidth="2" {...props}>
            <path d="M15 5l-7 7 7 7" />
        </Icon>
    );
}

export function SearchIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
        </Icon>
    );
}

export function ArrowLeftIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M19 12H5m6-6-6 6 6 6" />
        </Icon>
    );
}

export function ChevronIcon({
    direction,
    ...props
}: IconProps & { direction: 'forward' | 'down' }) {
    return (
        <Icon {...props}>
            {direction === 'down' ? <path d="m6 9 6 6 6-6" /> : <path d="m9 6 6 6-6 6" />}
        </Icon>
    );
}

export function InfoIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5.5m0-9v.1" />
        </Icon>
    );
}

export function GearIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M10.99 3.46h2.02l.53 2.33 1.76.73 2.02-1.27 1.43 1.43-1.27 2.02.73 1.76 2.33.53v2.02l-2.33.53-.73 1.76 1.27 2.02-1.43 1.43-2.02-1.27-1.76.73-.53 2.33h-2.02l-.53-2.33-1.76-.73-2.02 1.27-1.43-1.43 1.27-2.02-.73-1.76-2.33-.53v-2.02l2.33-.53.73-1.76-1.27-2.02 1.43-1.43 2.02 1.27 1.76-.73.53-2.33Z" />
            <circle cx="12" cy="12" r="2.75" />
        </Icon>
    );
}

export function CheckIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </Icon>
    );
}

export function ClockIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </Icon>
    );
}

export function AlertIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5m0 3.5v.1" />
        </Icon>
    );
}

export function TriangleIcon({ direction, ...props }: IconProps & { direction: 'up' | 'down' }) {
    return (
        <svg
            viewBox="0 0 8 8"
            width="8"
            height="8"
            fill="currentColor"
            aria-hidden="true"
            {...props}
        >
            {direction === 'up' ? <path d="M4 1 7.5 7h-7z" /> : <path d="M4 7 .5 1h7z" />}
        </svg>
    );
}
