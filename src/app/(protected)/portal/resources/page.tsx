/* eslint-disable @next/next/no-img-element */
"use client";

import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Archive,
  BookOpen,
  Download,
  FileText,
  ImageIcon,
  LibraryBig,
  Link2,
  LoaderCircle,
  Newspaper,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/rich-text-editor/Editor";
import {
  toApiError,
  useCreateSeminaryLibraryResourceMutation,
  useDeleteSeminaryLibraryResourceMutation,
  useSeminaryLibraryResourcesQuery,
  useUpdateSeminaryLibraryResourceMutation,
  useUploadSeminaryStudyMaterialMutation,
} from "@/features/seminary/seminary.hooks";
import type {
  SeminaryLibraryResource,
  SeminaryLibraryResourceCategory,
  SeminaryStudyMaterialStatus,
} from "@/features/seminary/seminary.types";
import { useToast } from "@/hooks/use-toast";

const resourceCategories = [
  "E-Book",
  "Academic Journal",
  "Thesis & Dissertation",
  "Archive & Collection",
] as const;

type ResourceCategory = (typeof resourceCategories)[number];

const categoryValueMap: Record<
  ResourceCategory,
  SeminaryLibraryResourceCategory
> = {
  "E-Book": "EBOOK",
  "Academic Journal": "ACADEMIC_JOURNAL",
  "Thesis & Dissertation": "THESIS_DISSERTATION",
  "Archive & Collection": "ARCHIVE_COLLECTION",
};

const valueCategoryMap: Record<
  SeminaryLibraryResourceCategory,
  ResourceCategory
> = {
  EBOOK: "E-Book",
  ACADEMIC_JOURNAL: "Academic Journal",
  THESIS_DISSERTATION: "Thesis & Dissertation",
  ARCHIVE_COLLECTION: "Archive & Collection",
};

type LibraryResource = Omit<
  SeminaryLibraryResource,
  "author" | "description" | "category"
> & {
  author: string;
  description: string;
  thumbnailUrl: string | null;
  category: ResourceCategory;
};

type ResourceForm = {
  title: string;
  author: string;
  description: string;
  abstract: string;
  keywords: string;
  references: string;
  primaryLanguage: string;
  subjects: string;
  journalSection: string;
  publicationDate: string;
  doi: string;
  iz: string;
  category: ResourceCategory;
  status: "PUBLISHED" | "DRAFT";
  resourceSource: "UPLOAD" | "URL";
  resourceUrl: string;
  file?: File;
  thumbnail?: File;
  thumbnailUrl: string | null;
};

const initialForm: ResourceForm = {
  title: "",
  author: "",
  description: "",
  abstract: "",
  keywords: "",
  references: "",
  primaryLanguage: "",
  subjects: "",
  journalSection: "",
  publicationDate: "",
  doi: "",
  iz: "",
  category: "E-Book",
  status: "DRAFT",
  resourceSource: "UPLOAD",
  resourceUrl: "",
  thumbnailUrl: null,
};

const categoryIcon = (category: ResourceCategory) => {
  const className = "size-5";
  if (category === "Academic Journal")
    return <Newspaper className={className} />;
  if (category === "Thesis & Dissertation")
    return <FileText className={className} />;
  if (category === "Archive & Collection")
    return <Archive className={className} />;
  return <BookOpen className={className} />;
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
    new Date(value),
  );

export default function DigitalLibraryManagementPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    "ALL" | ResourceCategory
  >("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingResource, setEditingResource] =
    useState<LibraryResource | null>(null);
  const [form, setForm] = useState<ResourceForm>(initialForm);

  const resourcesQuery = useSeminaryLibraryResourcesQuery({
    limit: 100,
    page: 1,
  });
  const uploadMutation = useUploadSeminaryStudyMaterialMutation();
  const createMutation = useCreateSeminaryLibraryResourceMutation();
  const updateMutation = useUpdateSeminaryLibraryResourceMutation();
  const deleteMutation = useDeleteSeminaryLibraryResourceMutation();

  const resources = useMemo<LibraryResource[]>(
    () =>
      (resourcesQuery.data?.data ?? []).map((resource) => ({
        ...resource,
        author: resource.author ?? "",
        description: resource.description ?? "",
        category: valueCategoryMap[resource.category],
      })),
    [resourcesQuery.data?.data],
  );

  const filteredResources = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return resources.filter((resource) => {
      const matchesCategory =
        categoryFilter === "ALL" || resource.category === categoryFilter;
      const matchesSearch =
        !searchTerm ||
        [
          resource.title,
          resource.author,
          resource.description,
          resource.fileName,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(searchTerm));
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, resources, search]);

  const openCreateDialog = () => {
    setEditingResource(null);
    setForm(initialForm);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
    setDialogOpen(true);
  };

  const openEditDialog = (resource: LibraryResource) => {
    setEditingResource(resource);
    setForm({
      title: resource.title,
      author: resource.author,
      description: resource.description,
      abstract: resource.abstract ?? "",
      keywords: resource.keywords.join(", "),
      references: resource.references ?? "",
      primaryLanguage: resource.primaryLanguage ?? "",
      subjects: resource.subjects.join(", "),
      journalSection: resource.journalSection ?? "",
      publicationDate: resource.publicationDate?.slice(0, 10) ?? "",
      doi: resource.doi ?? "",
      iz: resource.iz ?? "",
      category: resource.category,
      status: resource.status,
      resourceSource: "URL",
      resourceUrl: resource.fileUrl,
      thumbnailUrl: resource.thumbnailUrl,
    });
    setDialogOpen(true);
  };

  const selectFile = (file?: File) => {
    if (!file) return;
    setForm((current) => ({
      ...current,
      file,
      title: current.title || file.name.replace(/\.[^.]+$/, ""),
    }));
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) =>
    selectFile(event.target.files?.[0]);
  const onFileDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    selectFile(event.dataTransfer.files[0]);
  };
  const selectThumbnail = (thumbnail?: File) => {
    if (!thumbnail) return;
    setForm((current) => ({
      ...current,
      thumbnail,
      thumbnailUrl: URL.createObjectURL(thumbnail),
    }));
  };
  const onThumbnailChange = (event: ChangeEvent<HTMLInputElement>) =>
    selectThumbnail(event.target.files?.[0]);

  const saveResource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hasUrlSource =
      form.resourceSource === "URL" && form.resourceUrl.trim();
    if (!form.title.trim() || (!editingResource && !form.file && !hasUrlSource))
      return;

    try {
      const thumbnailUpload = form.thumbnail
        ? await uploadMutation.mutateAsync(form.thumbnail)
        : null;
      const thumbnailUrl = thumbnailUpload?.fileUrl ?? form.thumbnailUrl;
      const basePayload = {
        title: form.title.trim(),
        author: form.author.trim() || undefined,
        description: form.description.trim() || undefined,
        abstract: form.abstract.trim() || undefined,
        keywords: form.keywords
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        references: form.references.trim() || undefined,
        primaryLanguage: form.primaryLanguage.trim() || undefined,
        subjects: form.subjects
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        journalSection: form.journalSection.trim() || undefined,
        publicationDate: form.publicationDate || null,
        doi: form.doi.trim() || undefined,
        iz: form.iz.trim() || undefined,
        category: categoryValueMap[form.category],
        status: form.status as SeminaryStudyMaterialStatus,
        thumbnailUrl,
      };

      if (editingResource) {
        await updateMutation.mutateAsync({
          id: editingResource.id,
          payload: {
            ...basePayload,
            fileUrl: editingResource.fileUrl,
            fileName: editingResource.fileName,
            mimeType: editingResource.mimeType ?? undefined,
            fileSize: editingResource.fileSize ?? undefined,
          },
        });
      } else if (form.resourceSource === "URL" && form.resourceUrl.trim()) {
        const resourceUrl = form.resourceUrl.trim();
        const fileName = decodeURIComponent(
          resourceUrl.split("?")[0].split("/").filter(Boolean).pop() ||
            "External resource",
        );
        await createMutation.mutateAsync({
          ...basePayload,
          fileUrl: resourceUrl,
          fileName,
          mimeType: "application/pdf",
        });
      } else if (form.file) {
        const uploaded = await uploadMutation.mutateAsync(form.file);
        await createMutation.mutateAsync({
          ...basePayload,
          fileUrl: uploaded.fileUrl,
          fileName: uploaded.fileName ?? form.file.name,
          mimeType:
            typeof uploaded.mimeType === "string"
              ? uploaded.mimeType
              : form.file.type,
          fileSize:
            typeof uploaded.fileSize === "number"
              ? uploaded.fileSize
              : form.file.size,
        });
      }

      toast({
        title: editingResource
          ? "Library resource updated"
          : "Library resource added",
        description: `${form.title.trim()} is ready in the digital library catalog.`,
        variant: "success",
      });
      setDialogOpen(false);
      setEditingResource(null);
      setForm(initialForm);
      await resourcesQuery.refetch();
    } catch (error) {
      toast({
        title: "Unable to save resource",
        description: toApiError(error).message ?? "Please try again.",
        variant: "error",
      });
    }
  };

  const deleteResource = async (resource: LibraryResource) => {
    if (!window.confirm(`Remove “${resource.title}” from the digital library?`))
      return;
    try {
      await deleteMutation.mutateAsync(resource.id);
      toast({
        title: "Library resource removed",
        description: `${resource.title} was deleted.`,
        variant: "success",
      });
      await resourcesQuery.refetch();
    } catch (error) {
      toast({
        title: "Unable to remove resource",
        description: toApiError(error).message ?? "Please try again.",
        variant: "error",
      });
    }
  };

  const publishedCount = resources.filter(
    (resource) => resource.status === "PUBLISHED",
  ).length;
  const stats = [
    {
      label: "Catalog resources",
      value: resources.length,
      icon: <LibraryBig className="size-5" />,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Published",
      value: publishedCount,
      icon: <BookOpen className="size-5" />,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Drafts",
      value: resources.length - publishedCount,
      icon: <FileText className="size-5" />,
      tone: "bg-amber-50 text-amber-700",
    },
  ];
  const isSaving =
    uploadMutation.isPending ||
    createMutation.isPending ||
    updateMutation.isPending;

  return (
    <section className="space-y-6 p-6 sm:p-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-blue-950 dark:text-blue-100">
            Resource management
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Maintain the e-books, journals, research papers, and archives
            available through the seminary&apos;s digital library.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="size-4" /> Add library resource
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border/70 py-0 shadow-sm">
            <CardContent className="flex items-center gap-4 p-5">
              <div
                className={`flex size-11 items-center justify-center rounded-lg ${stat.tone}`}
              >
                {stat.icon}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-3xl font-semibold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/70 gap-0! shadow-sm">
        <CardHeader className="border-b pb-5">
          <CardTitle className="text-lg">Library catalog</CardTitle>
          <p className="text-sm text-muted-foreground">
            Only files added here are part of the digital library catalog. Use
            Draft while a resource is still being reviewed.
          </p>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="grid gap-3 md:grid-cols-[1fr_250px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-9"
                placeholder="Search title, author, description, or file..."
              />
            </div>
            <Select
              value={categoryFilter}
              onValueChange={(value) =>
                setCategoryFilter(value as "ALL" | ResourceCategory)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All resource types</SelectItem>
                {resourceCategories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {resourcesQuery.isLoading ? (
            <div className="flex min-h-60 items-center justify-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" /> Loading library
              resources…
            </div>
          ) : filteredResources.length === 0 ? (
            <div className="flex min-h-60 flex-col items-center justify-center text-center">
              <LibraryBig className="size-10 text-muted-foreground/50" />
              <p className="mt-3 font-medium">No library resources found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add an e-book, journal, dissertation, or archive to begin the
                catalog.
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={openCreateDialog}
              >
                <Plus className="size-4" /> Add resource
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredResources.map((resource) => (
                <article
                  key={resource.id}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden border-b bg-muted/50 p-4">
                    {resource.thumbnailUrl ? (
                      <img
                        src={resource.thumbnailUrl}
                        alt={`Cover for ${resource.title}`}
                        className="h-full w-full rounded-lg object-contain shadow-sm"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-dashed bg-background text-muted-foreground">
                        <FileText className="size-9" />
                        <span className="mt-2 text-sm">No cover uploaded</span>
                      </div>
                    )}
                    <Badge
                      className="absolute right-4 top-4 shadow-sm"
                      variant={
                        resource.status === "PUBLISHED"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {resource.status === "PUBLISHED" ? "Published" : "Draft"}
                    </Badge>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        {categoryIcon(resource.category)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                          {resource.category.replaceAll("_", " ")}
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {resource.author || "Author not specified"}
                        </p>
                      </div>
                    </div>
                    <h2 className="mt-4 line-clamp-2 text-lg font-semibold leading-snug">
                      {resource.title}
                    </h2>
                    <p className="mt-3 line-clamp-3 min-h-18 text-sm leading-6 text-muted-foreground">
                      {resource.description ||
                        resource.abstract ||
                        "No description provided."}
                    </p>
                    {(resource.primaryLanguage ||
                      resource.subjects.length > 0) && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {resource.primaryLanguage && (
                          <Badge variant="secondary" className="font-normal">
                            {resource.primaryLanguage}
                          </Badge>
                        )}
                        {resource.subjects.slice(0, 2).map((subject) => (
                          <Badge
                            key={subject}
                            variant="outline"
                            className="font-normal"
                          >
                            {subject}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <div className="mt-4 border-t pt-3 text-xs text-muted-foreground">
                      <p className="truncate font-medium text-foreground/80">
                        {resource.fileName}
                      </p>
                      <p className="mt-1">
                        Added {formatDate(resource.createdAt)}
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button
                        className="flex-1"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          window.open(
                            resource.fileUrl,
                            "_blank",
                            "noopener,noreferrer",
                          )
                        }
                      >
                        <Download className="size-4" /> Open
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        aria-label={`Edit ${resource.title}`}
                        onClick={() => openEditDialog(resource)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        aria-label={`Delete ${resource.title}`}
                        onClick={() => deleteResource(resource)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setEditingResource(null);
            setForm(initialForm);
          }
        }}
      >
        <SheetContent
          side="right"
          className="flex h-full w-full max-w-xl! flex-col overflow-hidden p-0"
        >
          <form
            onSubmit={saveResource}
            className="flex min-h-0 flex-1 flex-col"
          >
            <SheetHeader className="shrink-0 border-b px-6 py-5 text-left">
              <SheetTitle>
                {editingResource
                  ? "Edit library resource"
                  : "Add library resource"}
              </SheetTitle>
              <SheetDescription>
                {editingResource
                  ? "Update the catalog details and publishing status."
                  : "Upload a source file and add the details students need to find it."}
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto">
              <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="resource-title">Title</Label>
                  <Input
                    id="resource-title"
                    required
                    value={form.title}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        title: event.target.value,
                      }))
                    }
                    placeholder="e.g. Theology for the Church"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resource-author">Author / editor</Label>
                  <Input
                    id="resource-author"
                    value={form.author}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        author: event.target.value,
                      }))
                    }
                    placeholder="e.g. Dennis, Allen"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Resource type</Label>
                  <Select
                    value={form.category}
                    onValueChange={(value) =>
                      setForm((current) => ({
                        ...current,
                        category: value as ResourceCategory,
                      }))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {resourceCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="resource-description">Description</Label>
                  <Textarea
                    id="resource-description"
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    placeholder="Describe the resource and its usefulness for study or research."
                    className="min-h-24"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="resource-abstract">Abstract</Label>
                  <Textarea
                    id="resource-abstract"
                    value={form.abstract}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        abstract: event.target.value,
                      }))
                    }
                    placeholder="Paste the article or resource abstract."
                    className="min-h-32"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="resource-keywords">Keywords</Label>
                  <Input
                    id="resource-keywords"
                    value={form.keywords}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        keywords: event.target.value,
                      }))
                    }
                    placeholder="Theology, ethics, ministry"
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate each keyword with a comma.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resource-language">Primary language</Label>
                  <Input
                    id="resource-language"
                    value={form.primaryLanguage}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        primaryLanguage: event.target.value,
                      }))
                    }
                    placeholder="e.g. English"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resource-section">Journal section</Label>
                  <Input
                    id="resource-section"
                    value={form.journalSection}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        journalSection: event.target.value,
                      }))
                    }
                    placeholder="e.g. Translation"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="resource-subjects">Subjects</Label>
                  <Input
                    id="resource-subjects"
                    value={form.subjects}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        subjects: event.target.value,
                      }))
                    }
                    placeholder="Religious studies, theology, ethics"
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate each subject with a comma.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resource-publication-date">
                    Publication date
                  </Label>
                  <Input
                    id="resource-publication-date"
                    type="date"
                    value={form.publicationDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        publicationDate: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resource-doi">
                    DOI{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="resource-doi"
                    value={form.doi}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        doi: event.target.value,
                      }))
                    }
                    placeholder="e.g. 10.5281/zenodo.1488618"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resource-iz">
                    IZ{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="resource-iz"
                    value={form.iz}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        iz: event.target.value,
                      }))
                    }
                    placeholder="e.g. https://izlik.org/JA38BB29FZ"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="resource-references">References</Label>
                  <RichTextEditor
                    value={form.references}
                    onChange={(references) =>
                      setForm((current) => ({ ...current, references }))
                    }
                    placeholder="Paste or format the bibliography and references list."
                  />
                  <p className="text-xs text-muted-foreground">
                    Use the toolbar for ordered lists, italics, links, and other
                    citation formatting.
                  </p>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Publishing status</Label>
                  <Select
                    value={form.status}
                    onValueChange={(value) =>
                      setForm((current) => ({
                        ...current,
                        status: value as ResourceForm["status"],
                      }))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DRAFT">Draft</SelectItem>
                      <SelectItem value="PUBLISHED">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Catalog thumbnail</Label>
                  <input
                    ref={thumbnailInputRef}
                    type="file"
                    className="sr-only"
                    id="resource-thumbnail"
                    onChange={onThumbnailChange}
                    accept="image/jpeg,image/png,image/webp"
                  />
                  <div className="flex flex-col gap-4 rounded-lg border border-dashed bg-muted/20 p-4 sm:flex-row sm:items-center">
                    <div
                      className="aspect-3/4 w-28 shrink-0 rounded-md border bg-muted bg-cover bg-center shadow-sm"
                      style={
                        form.thumbnailUrl
                          ? { backgroundImage: `url(${form.thumbnailUrl})` }
                          : undefined
                      }
                    >
                      {!form.thumbnailUrl && (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          <ImageIcon className="size-6" />
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => thumbnailInputRef.current?.click()}
                      className="flex min-h-24 flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-background px-3 text-sm font-medium transition hover:bg-muted/50"
                    >
                      <ImageIcon className="size-5 text-green-700" />
                      {form.thumbnail
                        ? form.thumbnail.name
                        : form.thumbnailUrl
                          ? "Replace thumbnail"
                          : "Upload cover thumbnail"}
                      <span className="text-xs font-normal text-muted-foreground">
                        JPG, PNG, or WebP. Portrait covers look best.
                      </span>
                    </button>
                  </div>
                </div>
                {!editingResource && (
                  <div className="space-y-3 sm:col-span-2">
                    <div>
                      <Label>Resource source</Label>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Upload the document to the portal or add a direct link
                        to its PDF.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          form.resourceSource === "UPLOAD" ? "default" : "ghost"
                        }
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            resourceSource: "UPLOAD",
                          }))
                        }
                      >
                        <Upload className="size-4" /> Upload file
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          form.resourceSource === "URL" ? "default" : "ghost"
                        }
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            resourceSource: "URL",
                          }))
                        }
                      >
                        <Link2 className="size-4" /> Use URL
                      </Button>
                    </div>
                    {form.resourceSource === "URL" ? (
                      <div className="space-y-2 rounded-lg border bg-muted/20 p-4">
                        <Label htmlFor="resource-url">Direct PDF URL</Label>
                        <Input
                          id="resource-url"
                          type="url"
                          value={form.resourceUrl}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              resourceUrl: event.target.value,
                            }))
                          }
                          placeholder="https://example.org/article.pdf"
                          required
                        />
                        <p className="text-xs text-muted-foreground">
                          Use a direct, publicly accessible link to the PDF. The
                          original file remains hosted at its source.
                        </p>
                      </div>
                    ) : (
                      <>
                        <Label>Resource file</Label>
                        <input
                          ref={fileInputRef}
                          type="file"
                          className="sr-only"
                          id="resource-file"
                          onChange={onFileChange}
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.mp3,.mp4"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={onFileDrop}
                          className="flex min-h-32 w-full flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 p-4 text-center transition hover:bg-muted/50"
                        >
                          <Upload className="size-5 text-green-700" />
                          <span className="mt-2 text-sm font-medium">
                            {form.file
                              ? form.file.name
                              : "Choose or drop a resource file"}
                          </span>
                          <span className="mt-1 text-xs text-muted-foreground">
                            PDF, Office documents, media, and common images are
                            supported.
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
            <SheetFooter className="shrink-0 flex-row justify-end border-t bg-background px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button disabled={isSaving}>
                {isSaving && <LoaderCircle className="size-4 animate-spin" />}
                {editingResource ? "Save changes" : "Add to catalog"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </section>
  );
}
