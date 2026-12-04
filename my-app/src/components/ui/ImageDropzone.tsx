import {ChangeEvent, DragEvent, FC, useEffect, useMemo, useState} from "react";
import {cn} from "../../utils/cn.ts";
import {errorClass, hintClass, labelClass} from "./fieldStyles.ts";

export interface ExistingImage {
    key: string | number;
    url: string;
}

interface Props {
    id: string;
    label: string;
    /** Newly picked files (not uploaded yet). */
    files: File[];
    onChange: (files: File[]) => void;
    /** Several images (gallery) instead of one. */
    multiple?: boolean;
    /** Images already on the server, e.g. when editing. In single mode a picked file replaces it. */
    existing?: ExistingImage[];
    /** Enables the remove button on existing images (multiple mode). */
    onRemoveExisting?: (key: ExistingImage["key"]) => void;
    error?: string | false;
    hint?: string;
}

const isImage = (f: File) => f.type.startsWith("image/");

/** Click-or-drop image picker with previews. */
const ImageDropzone: FC<Props> = ({
    id, label, files, onChange, multiple = false, existing = [], onRemoveExisting, error, hint,
}) => {
    const [dragging, setDragging] = useState(false);

    const previews = useMemo(() => files.map(f => URL.createObjectURL(f)), [files]);
    useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews]);

    const add = (picked: File[]) => {
        const images = picked.filter(isImage);
        if (images.length === 0) return;
        onChange(multiple ? [...files, ...images] : [images[0]]);
    };

    const onInput = (e: ChangeEvent<HTMLInputElement>) => {
        add(Array.from(e.currentTarget.files ?? []));
        e.currentTarget.value = ""; // allow picking the same file again
    };

    const onDrop = (e: DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        setDragging(false);
        add(Array.from(e.dataTransfer.files));
    };

    const removeFile = (index: number) => onChange(files.filter((_, i) => i !== index));

    const dropProps = {
        htmlFor: id,
        onDragOver: (e: DragEvent<HTMLLabelElement>) => { e.preventDefault(); setDragging(true); },
        onDragLeave: () => setDragging(false),
        onDrop,
    };
    const zoneClass = cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors",
        error ? "border-red-300 bg-red-50" : dragging ? "border-indigo-400 bg-indigo-50" : "border-slate-300 bg-slate-50 hover:bg-slate-100",
    );
    const prompt = (
        <>
            <i className="bi bi-cloud-arrow-up text-3xl text-slate-400" aria-hidden="true"/>
            <span className="mt-2 text-sm text-slate-600">
                <span className="font-semibold text-indigo-600">Click to upload</span> or drag and drop
            </span>
            <span className="mt-1 text-xs text-slate-400">PNG, JPG, WEBP</span>
        </>
    );

    // Single image: a picked file replaces the current one.
    const single = !multiple && (previews[0] ?? existing[0]?.url);

    return (
        <div className="mb-5">
            <span className={labelClass}>{label}</span>

            {multiple ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {existing.map(img => (
                        <Thumb key={`e-${img.key}`} url={img.url}
                               onRemove={onRemoveExisting ? () => onRemoveExisting(img.key) : undefined}/>
                    ))}
                    {previews.map((url, i) => (
                        <Thumb key={url} url={url} isNew onRemove={() => removeFile(i)}/>
                    ))}
                    <label {...dropProps} className={cn(zoneClass, "aspect-square p-2")}>{prompt}</label>
                </div>
            ) : (
                <div className="relative">
                    <label {...dropProps} className={cn(zoneClass, "h-56 overflow-hidden p-2")}>
                        {single ? <img src={single} alt="Selected" className="max-h-full max-w-full rounded-lg object-contain"/> : prompt}
                    </label>
                    {files.length > 0 && (
                        <button type="button" onClick={() => removeFile(0)}
                                className="absolute right-2 top-2 rounded-lg bg-white/90 px-2 py-1 text-xs font-medium text-slate-700 shadow hover:bg-white">
                            <i className="bi bi-x-lg" aria-hidden="true"/> {existing.length ? "Keep current" : "Remove"}
                        </button>
                    )}
                </div>
            )}

            <input id={id} type="file" accept="image/*" multiple={multiple} className="sr-only" onChange={onInput}
                   aria-describedby={error || hint ? `${id}-msg` : undefined}/>
            {error
                ? <p id={`${id}-msg`} className={errorClass}>{error}</p>
                : hint && <p id={`${id}-msg`} className={hintClass}>{hint}</p>}
        </div>
    );
};

const Thumb: FC<{ url: string; isNew?: boolean; onRemove?: () => void }> = ({url, isNew, onRemove}) => (
    <div className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white">
        <img src={url} alt="" className="h-full w-full object-cover"/>
        {isNew && <span className="absolute left-2 top-2 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">NEW</span>}
        {onRemove && (
            <button type="button" onClick={onRemove} aria-label="Remove image"
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-red-600 hover:text-white">
                <i className="bi bi-x-lg text-xs" aria-hidden="true"/>
            </button>
        )}
    </div>
);

export default ImageDropzone;
