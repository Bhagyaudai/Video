import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth-helpers";
import { withApi, parseJson, jsonOk } from "@/lib/api";
import { EditorActionSchema } from "@/lib/validators/schemas";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: Ctx) {
  return withApi(request, async () => {
    const { user } = await requireUser();
    const { id } = await ctx.params;
    const project = await prisma.project.findFirst({ where: { id, userId: user.id } });
    if (!project) throw new AuthError("Project not found", 404);

    const body = parseJson(EditorActionSchema, await request.json());
    const undoStack = Array.isArray(project.undoStack) ? [...(project.undoStack as object[])] : [];
    const redoStack = Array.isArray(project.redoStack) ? [...(project.redoStack as object[])] : [];

    if (body.action === "autosave") {
      if (project.editorState) {
        undoStack.push(project.editorState as object);
        if (undoStack.length > 50) undoStack.shift();
      }
      const updated = await prisma.project.update({
        where: { id },
        data: {
          editorState: body.editorState as object,
          undoStack,
          redoStack: [],
        },
      });
      return jsonOk({ project: updated });
    }

    if (body.action === "undo") {
      if (!undoStack.length) throw new AuthError("Nothing to undo", 400);
      const prev = undoStack.pop()!;
      if (project.editorState) redoStack.push(project.editorState as object);
      const updated = await prisma.project.update({
        where: { id },
        data: { editorState: prev, undoStack, redoStack },
      });
      return jsonOk({ project: updated });
    }

    if (body.action === "redo") {
      if (!redoStack.length) throw new AuthError("Nothing to redo", 400);
      const next = redoStack.pop()!;
      if (project.editorState) undoStack.push(project.editorState as object);
      const updated = await prisma.project.update({
        where: { id },
        data: { editorState: next, undoStack, redoStack },
      });
      return jsonOk({ project: updated });
    }

    // snapshot / version history
    const version = await prisma.projectVersion.create({
      data: {
        projectId: id,
        userId: user.id,
        label: body.label || `Version ${new Date().toISOString()}`,
        snapshot: {
          editorState: body.editorState || project.editorState,
          story: project.story,
          prompt: project.prompt,
          lyrics: project.lyrics,
        },
      },
    });
    return jsonOk({ version }, { status: 201 });
  });
}
