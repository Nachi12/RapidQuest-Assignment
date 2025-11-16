import React, { useState } from 'react';

export default function FilterPanel({ filters, onFiltersChange }) {
  const teams = ['Marketing', 'Sales', 'Product', 'General'];
  const types = ['pdf', 'docx', 'pptx', 'image', 'text'];

  const toggleFilter = (key, value) => {
    const current = filters[key];
    if (current === value) {
      const newFilters = { ...filters };
      delete newFilters[key];
      onFiltersChange(newFilters);
    } else {
      onFiltersChange({ ...filters, [key]: value });
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="font-semibold text-gray-900 mb-4">Filters</h3>

      <div className="space-y-4">
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Team</p>
          <div className="space-y-2">
            {teams.map((team) => (
              <label key={team} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.team === team}
                  onChange={() => toggleFilter('team', team)}
                  className="w-4 h-4 rounded border-gray-300 text-brand-600"
                />
                <span className="text-sm text-gray-700">{team}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="border-t pt-4">
          <p className="text-sm font-medium text-gray-700 mb-2">Type</p>
          <div className="space-y-2">
            {types.map((type) => (
              <label key={type} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.type === type}
                  onChange={() => toggleFilter('type', type)}
                  className="w-4 h-4 rounded border-gray-300 text-brand-600"
                />
                <span className="text-sm text-gray-700">{type.toUpperCase()}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
