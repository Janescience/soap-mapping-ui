const API_BASE_URL = 'http://localhost:8085/stgbpm/api'; // แก้ตาม backend ของคุณ

export const getAllProducts = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/products`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result.products || [];
  } catch (error) {
    console.error('Error fetching all products:', error);
    throw error;
  }
};

export const getProductMapping = async (productName) => {
  try {
    const response = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(productName)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        // Product ยังไม่มีข้อมูลใน database
        return null;
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error fetching product mapping:', error);
    throw error;
  }
};

export const saveProductMapping = async (productName, data) => {
  try {
    const response = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(productName)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error saving product mapping:', error);
    throw error;
  }
};

export const renameProduct = async (oldName, newName) => {
  try {
    const response = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(oldName)}/rename`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ newName }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error renaming product:', error);
    throw error;
  }
};

export const executeSoap = async (productName, jsonData) => {
  try {
    // Create FormData to send JSON as file
    const formData = new FormData();

    // Convert JSON object to Blob
    const jsonBlob = new Blob([JSON.stringify(jsonData, null, 2)], {
      type: 'application/json'
    });

    // Append as file with .json extension
    formData.append('jsonFile', jsonBlob, 'data.json');

    const response = await fetch(`${API_BASE_URL}/execute?productName=${encodeURIComponent(productName)}`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const result = await response.text();
    return result;
  } catch (error) {
    console.error('Error executing SOAP:', error);
    throw error;
  }
};
