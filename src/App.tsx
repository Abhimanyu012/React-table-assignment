import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { OverlayPanel } from 'primereact/overlaypanel';
import { InputNumber } from 'primereact/inputnumber';
import { useState, useEffect, useRef } from 'react';
import type { Artwork, ApiResponse } from './types';

function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [inputValue, setInputValue] = useState<number | null>(null);
  
  const itemsPerPage = 12;
  const panelRef = useRef<OverlayPanel>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const apiUrl = `https://api.artic.edu/api/v1/artworks?page=${currentPage}`;
      const res = await fetch(apiUrl);
      const json: ApiResponse = await res.json();
      
      // Update state with new data
      setArtworks(json.data);
      setTotalCount(json.pagination.total);
    } catch (error) {
      console.log('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentPage]);

  // Get selected items for current page only
  const selectedItems = artworks.filter(artwork => selectedIds.has(artwork.id));

  const onSelectionChange = (e: { value: Artwork[] }) => {
    const newSelection = e.value;
    const updatedSelection = new Set(selectedIds);
    
    // First add all newly selected items
    newSelection.forEach(artwork => {
      updatedSelection.add(artwork.id);
    });
    
    // Then remove items that were deselected on this page
    const currentPageIds = artworks.map(artwork => artwork.id);
    const newlySelectedIds = newSelection.map(artwork => artwork.id);
    
    // Check each item on current page
    currentPageIds.forEach(artworkId => {
      if (!newlySelectedIds.includes(artworkId)) {
        // This item was deselected, remove it
        updatedSelection.delete(artworkId);
      }
    });
    
    setSelectedIds(updatedSelection);
  };

  const changePage = (e: any) => {
    // PrimeReact uses 0-based indexing, so add 1
    const newPage = e.page + 1;
    setCurrentPage(newPage);
  };

  const selectMultipleRows = async () => {
    if (!inputValue || inputValue === 0) return;
    
    const newSelectedIds = new Set(selectedIds);
    
    if (inputValue > 0) {
      let rowsStillNeeded = inputValue;
      let pageNumber = 1;
      
      // Start with current page
      const rowsFromCurrentPage = Math.min(rowsStillNeeded, artworks.length);
      for (let i = 0; i < rowsFromCurrentPage; i++) {
        newSelectedIds.add(artworks[i].id);
      }
      rowsStillNeeded -= rowsFromCurrentPage;
      
      // Keep fetching more pages if needed
      while (rowsStillNeeded > 0) {
        pageNumber++;
        const maxPages = Math.ceil(totalCount / itemsPerPage);
        if (pageNumber > maxPages) break;
        
        try {
          const url = `https://api.artic.edu/api/v1/artworks?page=${pageNumber}`;
          const response = await fetch(url);
          const pageData: ApiResponse = await response.json();
          
          const rowsToTake = Math.min(rowsStillNeeded, pageData.data.length);
          for (let i = 0; i < rowsToTake; i++) {
            newSelectedIds.add(pageData.data[i].id);
          }
          rowsStillNeeded -= rowsToTake;
        } catch (error) {
          console.log('Error loading more pages:', error);
          break;
        }
      }
    } else {
      // Negative number - deselect rows
      const rowsToDeselect = Math.min(Math.abs(inputValue), artworks.length);
      for (let i = 0; i < rowsToDeselect; i++) {
        newSelectedIds.delete(artworks[i].id);
      }
    }
    
    setSelectedIds(newSelectedIds);
    setInputValue(null);
    panelRef.current?.hide();
  };

  const dropdownHeaderTemplate = () => {
    return (
      <div>
        <Button 
          icon="pi pi-chevron-down" 
          className="p-button-rounded p-button-text p-button-sm"
          onClick={(e) => panelRef.current?.toggle(e)}
          tooltip="Select specific number of rows"
        />
        <OverlayPanel ref={panelRef} className="p-3">
          <div className="flex flex-column gap-3">
            <label htmlFor="rowCount">Enter the number of rows to select</label>
            <InputNumber
              id="rowCount"
              value={inputValue}
              onValueChange={(e) => setInputValue(e.value ?? null)}
              placeholder="Enter number"
            />
            <Button 
              label="Apply Selection" 
              onClick={selectMultipleRows}
              disabled={inputValue === null || inputValue === 0}
              className="p-button-sm"
            />
          </div>
        </OverlayPanel>
      </div>
    );
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Art Institute of Chicago - Artwork </h1>
      
      <div className="card p-3 mb-4">
        <h3 className="text-xl font-semibold">Selected Artworks: {selectedIds.size}</h3>
      </div>

      <div className="card">
        <DataTable
          value={artworks}
          loading={loading}
          paginator
          rows={itemsPerPage}
          totalRecords={totalCount}
          lazy
          first={(currentPage - 1) * itemsPerPage}
          onPage={changePage}
          selection={selectedItems}
          onSelectionChange={onSelectionChange}
          selectionMode="multiple"
          dataKey="id"
          tableStyle={{ minWidth: '50rem' }}
        >
          <Column selectionMode="multiple" headerStyle={{ width: '3rem' }}></Column>
          <Column header={dropdownHeaderTemplate} headerStyle={{ width: '2rem' }} bodyStyle={{ textAlign: 'center' }} body={() => null}></Column>
          <Column field="title" header="Title" style={{ width: '25%' }}></Column>
          <Column field="artist_display" header="Artist" style={{ width: '20%' }}></Column>
          <Column field="place_of_origin" header="Origin" style={{ width: '15%' }}></Column>
          <Column field="inscriptions" header="Inscriptions" style={{ width: '20%' }}></Column>
          <Column field="date_start" header="Start Date" style={{ width: '10%' }}></Column>
          <Column field="date_end" header="End Date" style={{ width: '10%' }}></Column>
        </DataTable>
      </div>
    </div>
  );
}

export default App;