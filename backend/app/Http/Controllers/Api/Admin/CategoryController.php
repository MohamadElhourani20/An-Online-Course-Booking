<?php

namespace App\Http\Controllers\Api\Admin;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\ActivityLog;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index()
    {
        return CategoryResource::collection(Category::query()->withCount('courses')->orderBy('name')->get());
    }

    public function store(CategoryRequest $request): JsonResponse
    {
        $category = Category::create($request->validated());
        ActivityLog::record($request->user(), 'category.created', "Category \"{$category->name}\" was created", $category);

        return (new CategoryResource($category))->response()->setStatusCode(201);
    }

    public function update(CategoryRequest $request, Category $category): CategoryResource
    {
        $category->update($request->validated());
        ActivityLog::record($request->user(), 'category.updated', "Category \"{$category->name}\" was updated", $category);

        return new CategoryResource($category);
    }

    public function destroy(Request $request, Category $category): JsonResponse
    {
        if ($category->courses()->withTrashed()->exists()) {
            throw new ApiException('This category is used by courses and cannot be deleted.', 409, 'category_in_use');
        }

        $category->delete();
        ActivityLog::record($request->user(), 'category.deleted', "Category \"{$category->name}\" was deleted");

        return response()->json(['message' => 'The category has been deleted.']);
    }
}
