/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import bwipjs from "bwip-js/browser";
import { PDFDocument } from "pdf-lib";
import QRCode from "qrcode";
import {
  Check,
  ChevronsUpDown,
  Download,
  FileUp,
  LayoutTemplate,
  Settings2,
  UserPlus,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useGenerateSeminaryCredentialDocumentMutation,
  useSeminaryCoursesQuery,
  useSeminaryStudentsQuery,
} from "@/features/seminary/seminary.hooks";
import {
  getDiplomaFonts,
  removeDiplomaFont,
  saveDiplomaFonts,
} from "@/lib/diploma-fonts";
import { generateDiplomaBatchPdf } from "@/lib/diploma-pdf";
import { useToast } from "@/hooks/use-toast";

import { DiplomaLayoutPlacementDialog } from "./diploma-layout-placement-dialog";
import type {
  DiplomaCodePlacement,
  DiplomaCustomFont,
  DiplomaNamePlacement,
  UploadedDiplomaLayout,
} from "./diploma-layout.types";

const DEFAULT_NAME: DiplomaNamePlacement = {
  centerXPercent: 50,
  centerYPercent: 49,
  maxWidthPercent: 62,
  fontSizePercent: 4.8,
  colorHex: "#034316",
  forceUppercase: true,
  fontFamily: "times",
  fontWeight: "bold",
  fontStyle: "normal",
  textAlign: "center",
  underline: false,
};
const DEFAULT_CODES: DiplomaCodePlacement = {
  qr: {
    enabled: true,
    centerXPercent: 86,
    centerYPercent: 88,
    sizePercent: 11,
  },
  barcode: {
    enabled: true,
    centerXPercent: 24,
    centerYPercent: 90,
    widthPercent: 24,
    heightPercent: 7,
  },
};

type Props = { open: boolean; onOpenChange: (open: boolean) => void };
type Student = {
  studentId: string;
  name: string;
  programLevel: string;
  programCourse: string;
};

export function DiplomaGenerationSheet({ open, onOpenChange }: Props) {
  const { toast } = useToast();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const coursesQuery = useSeminaryCoursesQuery({
    page: 1,
    limit: 100,
    status: "ACTIVE",
  });
  const studentsQuery = useSeminaryStudentsQuery({
    page: 1,
    limit: 100,
    studentStatus: "ACTIVE",
  });
  const createCredential = useGenerateSeminaryCredentialDocumentMutation();
  const [program, setProgram] = useState("");
  const [courseId, setCourseId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
  const [layouts, setLayouts] = useState<UploadedDiplomaLayout[]>([]);
  const [selectedLayoutId, setSelectedLayoutId] = useState("");
  const [editingLayoutId, setEditingLayoutId] = useState("");
  const [customFonts, setCustomFonts] = useState<DiplomaCustomFont[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const layoutsRef = useRef<UploadedDiplomaLayout[]>([]);
  const previewUrlRef = useRef("");

  const courses = useMemo(
    () =>
      (coursesQuery.data?.data ?? []).filter(
        (course) => course.status === "ACTIVE",
      ),
    [coursesQuery.data],
  );
  const programs = useMemo(
    () => [...new Set(courses.map((course) => course.program))],
    [courses],
  );
  const programCourses = useMemo(
    () => courses.filter((course) => course.program === program),
    [courses, program],
  );
  const selectedCourse =
    programCourses.find((course) => course.id === courseId) ?? null;
  const students = useMemo<Student[]>(
    () =>
      (studentsQuery.data?.data ?? []).flatMap((student) =>
        student.studentId
          ? [
              {
                studentId: student.studentId,
                name:
                  [student.givenName, student.middleName, student.surname]
                    .filter(Boolean)
                    .join(" ") || student.studentId,
                programLevel: student.programLevel ?? "",
                programCourse: student.programCourse ?? "",
              },
            ]
          : [],
      ),
    [studentsQuery.data],
  );
  const eligibleStudents = useMemo(
    () =>
      selectedCourse
        ? students.filter(
            (student) =>
              student.programLevel === program &&
              student.programCourse.trim().toLowerCase() ===
                selectedCourse.courseName.trim().toLowerCase(),
          )
        : [],
    [program, selectedCourse, students],
  );
  const selectedStudents = useMemo(
    () =>
      selectedStudentIds
        .map((studentId) =>
          eligibleStudents.find((student) => student.studentId === studentId),
        )
        .filter((student): student is Student => Boolean(student)),
    [eligibleStudents, selectedStudentIds],
  );
  const selectedLayout =
    layouts.find((layout) => layout.id === selectedLayoutId) ?? null;
  const editingLayout =
    layouts.find((layout) => layout.id === editingLayoutId) ?? null;
  const ready = Boolean(
    selectedCourse && selectedLayout && selectedStudents.length,
  );

  useEffect(() => {
    void getDiplomaFonts()
      .then(setCustomFonts)
      .catch(() =>
        toast({
          title: "Font library unavailable",
          description: "Custom fonts could not be read from this browser.",
          variant: "warning",
        }),
      );
  }, [toast]);
  useEffect(() => {
    setCourseId("");
    setSelectedStudentIds([]);
  }, [program]);
  useEffect(() => {
    setSelectedStudentIds([]);
  }, [courseId]);
  // Keep object URLs alive while the sheet is open. The PDF generator fetches
  // the selected template from its blob URL, so revoking it on every state
  // update makes generation fail with "Failed to fetch".
  useEffect(() => {
    layoutsRef.current = layouts;
  }, [layouts]);
  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);
  useEffect(
    () => () => {
      layoutsRef.current.forEach(
        (layout) =>
          layout.previewUrl.startsWith("blob:") &&
          URL.revokeObjectURL(layout.previewUrl),
      );
      if (previewUrlRef.current.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    },
    [],
  );

  const toggleStudent = (studentId: string) =>
    setSelectedStudentIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId],
    );

  const handleTemplateUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []).filter(
      (file) =>
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf"),
    );
    if (!files.length) {
      toast({
        title: "Choose a PDF template",
        description: "Diploma layouts must be PDF files.",
        variant: "warning",
      });
      return;
    }
    const uploaded: UploadedDiplomaLayout[] = [];
    for (const file of files) {
      try {
        const pdf = await PDFDocument.load(await file.arrayBuffer());
        const { width, height } = pdf.getPage(0).getSize();
        uploaded.push({
          id: `${file.name}-${file.size}-${file.lastModified}`,
          name: file.name.replace(/\.[^/.]+$/, ""),
          fileName: file.name,
          previewUrl: URL.createObjectURL(file),
          pageWidth: width,
          pageHeight: height,
          namePlacement: { ...DEFAULT_NAME },
          codePlacement: {
            qr: { ...DEFAULT_CODES.qr },
            barcode: { ...DEFAULT_CODES.barcode },
          },
        });
      } catch {
        toast({
          title: "Unreadable template",
          description: `${file.name} could not be read as a diploma PDF.`,
          variant: "warning",
        });
      }
    }
    if (uploaded.length) {
      setLayouts((current) => [...current, ...uploaded]);
      setSelectedLayoutId((current) => current || uploaded[0].id);
      toast({
        title: "Diploma template uploaded",
        description: `${uploaded.length} layout${uploaded.length === 1 ? "" : "s"} is ready for placement.`,
        variant: "success",
      });
    }
    event.target.value = "";
  };

  const generateBarcode = (value: string) => {
    const canvas = document.createElement("canvas");
    bwipjs.toCanvas(canvas, {
      bcid: "ean13",
      text: value,
      scale: 3,
      height: 22,
      includetext: true,
      textxalign: "center",
      textsize: 10,
      backgroundcolor: "FFFFFF",
    });
    return canvas.toDataURL("image/png");
  };

  const generate = async () => {
    if (!ready || !selectedLayout || !selectedCourse) return;
    try {
      setIsGenerating(true);
      const baseUrl =
        process.env.NEXT_PUBLIC_SEMINARY_URL?.replace(/\/$/, "") ??
        window.location.origin;
      const entries = await Promise.all(
        selectedStudents.map(async (student) => {
          const credential = await createCredential.mutateAsync({
            studentId: student.studentId,
            payload: {
              type: "DIPLOMA",
              title: `Diploma in ${selectedCourse.courseName}`,
            },
          });
          const verificationUrl = `${baseUrl}/credentials/verify/${encodeURIComponent(credential.data.verificationToken)}`;
          return {
            recipientName: student.name,
            qrCodeDataUrl: await QRCode.toDataURL(verificationUrl, {
              width: 400,
              margin: 2,
            }),
            barcodeDataUrl: credential.data.barcodeNumber
              ? generateBarcode(credential.data.barcodeNumber)
              : null,
          };
        }),
      );
      const file = await generateDiplomaBatchPdf({
        layoutUrl: selectedLayout.previewUrl,
        entries,
        namePlacement: selectedLayout.namePlacement,
        codePlacement: selectedLayout.codePlacement,
        customFonts,
      });
      const nextPreviewUrl = URL.createObjectURL(file);
      setPreviewUrl((current) => {
        if (current.startsWith("blob:")) URL.revokeObjectURL(current);
        return nextPreviewUrl;
      });
      const anchor = document.createElement("a");
      anchor.href = nextPreviewUrl;
      anchor.download = `${selectedLayout.name.replace(/[\\/:*?"<>|]+/g, "-")}-batch.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      toast({
        title: "Diplomas generated",
        description: `${entries.length} diploma${entries.length === 1 ? "" : "s"} was generated, credentialed, and downloaded.`,
        variant: "success",
      });
    } catch (error) {
      toast({
        title: "Unable to generate diplomas",
        description:
          error instanceof Error
            ? error.message
            : "Please review the selected template and recipients.",
        variant: "error",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full max-w-full! gap-0 overflow-y-auto p-0 xl:max-w-[calc(100vw-2rem)]!"
      >
        <SheetHeader className="border-b px-6 py-5 text-left">
          <SheetTitle>Generate Diploma Batch</SheetTitle>
          <SheetDescription>
            Choose the program and course first, then select enrolled students
            and personalize a program-specific diploma PDF.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-6 p-6 xl:grid-cols-[430px_minmax(0,1fr)]">
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>1. Program and course</CardTitle>
                <CardDescription>
                  Students are limited to the active enrollment matching this
                  program and course.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid lg:grid-cols-2 gap-3">
                <Select value={program} onValueChange={setProgram}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose program" />
                  </SelectTrigger>
                  <SelectContent>
                    {programs.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option.replaceAll("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={courseId}
                  onValueChange={setCourseId}
                  disabled={!program}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        program ? "Choose course" : "Choose program first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {programCourses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.courseCode} - {course.courseName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>2. Eligible students</CardTitle>
                <CardDescription>
                  {selectedCourse
                    ? `${eligibleStudents.length} currently active student${eligibleStudents.length === 1 ? "" : "s"} in ${selectedCourse.courseName}.`
                    : "Select a program and course to load students."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Popover
                  open={studentPickerOpen}
                  onOpenChange={setStudentPickerOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-between"
                      disabled={!selectedCourse}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <UserPlus className="size-4" />
                        {selectedStudents.length
                          ? `${selectedStudents.length} student${selectedStudents.length === 1 ? "" : "s"} selected`
                          : "Choose students"}
                      </span>
                      <ChevronsUpDown className="size-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-105 p-0">
                    <Command>
                      <CommandInput placeholder="Search eligible students..." />
                      <CommandList>
                        <CommandEmpty>
                          {selectedCourse
                            ? "No matching enrolled students."
                            : "Choose a course first."}
                        </CommandEmpty>
                        <CommandGroup>
                          {eligibleStudents.map((student) => (
                            <CommandItem
                              key={student.studentId}
                              value={`${student.name} ${student.studentId}`}
                              onSelect={() => toggleStudent(student.studentId)}
                            >
                              <div className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate font-medium">
                                  {student.name}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {student.studentId}
                                </span>
                              </div>
                              {selectedStudentIds.includes(
                                student.studentId,
                              ) ? (
                                <Check className="size-4" />
                              ) : null}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {selectedStudents.length ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedStudents.map((student) => (
                      <Badge
                        key={student.studentId}
                        variant="secondary"
                        className="gap-1.5 rounded-full px-2 py-1"
                      >
                        <Checkbox
                          checked
                          onCheckedChange={() =>
                            toggleStudent(student.studentId)
                          }
                        />
                        <span>{student.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleStudent(student.studentId)}
                          aria-label={`Remove ${student.name}`}
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
            <Card
              className={
                !selectedCourse ? "pointer-events-none opacity-60" : ""
              }
            >
              <CardHeader>
                <CardTitle>3. Program diploma template</CardTitle>
                <CardDescription>
                  Upload the approved PDF for{" "}
                  {selectedCourse?.courseName ?? "the selected course"}, then
                  set its element positions.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  className="hidden"
                  onChange={(event) => void handleTemplateUpload(event)}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={!selectedCourse}
                  onClick={() => uploadInputRef.current?.click()}
                >
                  <FileUp className="size-4" />
                  Upload diploma PDF
                </Button>
                {layouts.length ? (
                  <div className="space-y-2">
                    {layouts.map((layout) => (
                      <div
                        key={layout.id}
                        className={`rounded-xl border p-3 ${layout.id === selectedLayoutId ? "border-emerald-700 bg-emerald-50/50" : ""}`}
                      >
                        <button
                          type="button"
                          className="w-full text-left"
                          onClick={() => setSelectedLayoutId(layout.id)}
                        >
                          <p className="truncate font-medium">{layout.name}</p>
                          <p className="text-xs text-muted-foreground">
                            PDF layout - {Math.round(layout.pageWidth)} ×{" "}
                            {Math.round(layout.pageHeight)}
                          </p>
                        </button>
                        <div className="mt-2 flex justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingLayoutId(layout.id)}
                          >
                            <Settings2 className="size-4" />
                            Set elements
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No diploma layout uploaded yet.
                  </p>
                )}
              </CardContent>
            </Card>
            <Button
              className="w-full"
              disabled={!ready || isGenerating}
              onClick={() => void generate()}
            >
              <Download className="size-4" />
              {isGenerating
                ? "Generating diplomas..."
                : "Generate & download diploma batch"}
            </Button>
          </div>
          <Card className="min-h-120 overflow-hidden">
            <CardHeader className="border-b bg-accent/20">
              <CardTitle>Diploma preview</CardTitle>
              <CardDescription>
                The selected PDF is personalized with each recipient name, QR
                verification code, and barcode.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {previewUrl ? (
                <iframe
                  title="Generated diploma batch preview"
                  src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                  className="h-[70vh] w-full rounded-xl border bg-white"
                />
              ) : selectedLayout ? (
                <iframe
                  title="Diploma template preview"
                  src={`${selectedLayout.previewUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                  className="h-[70vh] w-full rounded-xl border bg-white"
                />
              ) : (
                <div className="flex h-100 flex-col items-center justify-center rounded-2xl border border-dashed text-center">
                  <LayoutTemplate className="size-10 text-muted-foreground" />
                  <p className="mt-4 font-medium">
                    Upload a diploma template to preview it here.
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Use a separate PDF layout for each program or course as
                    needed.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <DiplomaLayoutPlacementDialog
          layout={editingLayout}
          open={Boolean(editingLayout)}
          onOpenChange={(value) => !value && setEditingLayoutId("")}
          onSave={(id, placement) => {
            setLayouts((current) =>
              current.map((layout) =>
                layout.id === id ? { ...layout, ...placement } : layout,
              ),
            );
            toast({
              title: "Diploma placement saved",
              description:
                "This template will use the selected name, QR, and barcode positions.",
              variant: "success",
            });
          }}
          customFonts={customFonts}
          onUploadFonts={async (files) => {
            const supported = files.filter((file) =>
              /\.(ttf|otf)$/i.test(file.name),
            );
            if (!supported.length) {
              toast({
                title: "Unsupported font",
                description: "Use .ttf or .otf files.",
                variant: "warning",
              });
              return;
            }
            const fonts = await Promise.all(
              supported.map(async (file) => ({
                id: `diploma-font-${file.name}-${file.size}-${file.lastModified}`,
                family: file.name.replace(/\.(ttf|otf)$/i, ""),
                fileName: file.name,
                format: file.name.toLowerCase().endsWith(".otf")
                  ? ("otf" as const)
                  : ("ttf" as const),
                bytes: await file.arrayBuffer(),
              })),
            );
            await saveDiplomaFonts(fonts);
            setCustomFonts((current) => [
              ...current.filter(
                (font) => !fonts.some((next) => next.id === font.id),
              ),
              ...fonts,
            ]);
          }}
          onRemoveFont={async (id) => {
            await removeDiplomaFont(id);
            setCustomFonts((current) =>
              current.filter((font) => font.id !== id),
            );
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
