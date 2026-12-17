import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
            <h1 className="text-[20px] leading-7 font-semibold">
                We couldn&apos;t find that stock
            </h1>
            <p className="text-text-weak">It may have been delisted, or the link is wrong.</p>
            <Link
                href="/markets"
                className="mt-4 flex min-h-11 items-center rounded-full bg-primary px-5 text-[14px] leading-5 font-medium text-primary-foreground"
            >
                Back to markets
            </Link>
        </div>
    );
}
