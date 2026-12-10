<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityLogResource;
use App\Models\ActivityLog;
use Illuminate\Http\Request;

class ActivityLogController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['action' => ['nullable', 'string', 'max:60'], 'search' => ['nullable', 'string', 'max:100'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100']]);

        $query = ActivityLog::query()->with('user:id,name')
            ->when($request->filled('action'), fn ($q) => $q->where('action', 'like', addcslashes($request->input('action'), '%_\\').'%'))
            ->when($request->filled('search'), fn ($q) => $q->where('description', 'like', '%'.addcslashes($request->input('search'), '%_\\').'%'))
            ->latest('created_at')->latest('id');

        return ActivityLogResource::collection($query->paginate($request->integer('per_page', 20)));
    }
}
