<?php

namespace App\Http\Controllers\Api\Admin;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LanguageRequest;
use App\Http\Resources\LanguageResource;
use App\Models\ActivityLog;
use App\Models\Language;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LanguageController extends Controller
{
    public function index()
    {
        return LanguageResource::collection(Language::query()->withCount('courses')->orderBy('name')->get());
    }

    public function store(LanguageRequest $request): JsonResponse
    {
        $language = Language::create($request->validated());
        ActivityLog::record($request->user(), 'language.created', "Language \"{$language->name}\" was created", $language);

        return (new LanguageResource($language))->response()->setStatusCode(201);
    }

    public function update(LanguageRequest $request, Language $language): LanguageResource
    {
        $language->update($request->validated());
        ActivityLog::record($request->user(), 'language.updated', "Language \"{$language->name}\" was updated", $language);

        return new LanguageResource($language);
    }

    public function destroy(Request $request, Language $language): JsonResponse
    {
        if ($language->courses()->withTrashed()->exists()) {
            throw new ApiException('This language is used by courses and cannot be deleted. Deactivate it instead.', 409, 'language_in_use');
        }

        $language->delete();
        ActivityLog::record($request->user(), 'language.deleted', "Language \"{$language->name}\" was deleted");

        return response()->json(['message' => 'The language has been deleted.']);
    }
}
